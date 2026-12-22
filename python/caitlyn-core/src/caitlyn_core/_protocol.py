"""ai.caitlyn.protocols#restJson: HTTP bindings as restJson1, RFC 9457 errors chosen by status,
Caitlyn-Request-Id, unknown fields kept. Shared by the sync and async clients (no I/O here)."""

from __future__ import annotations

import base64
import functools
import json
import typing
import uuid
from collections.abc import Mapping, Sequence
from datetime import datetime
from enum import Enum
from typing import Any, cast
from urllib.parse import quote

import httpx
import pydantic
from pydantic import BaseModel

from ._errors import CaitlynError, NotSupportedByServer
from ._filters import clauses, query_pairs
from ._ranges import check_ranges
from ._models import CaitlynModel, FieldError, ResponseMetadata
from ._retry import parse_retry_after
from ._spec import OperationSpec
from ._time import rfc3339

REQUEST_ID_HEADER = "Caitlyn-Request-Id"
API_VERSION_HEADER = "Caitlyn-Api-Version"
"""A response header only: the server's model version."""
SDK_MODEL_HEADER = "Caitlyn-Sdk-Model"


def to_wire(value: object) -> Any:
    """A Python value as JSON: models by wire name, enums by value, timestamps as RFC 3339."""
    if isinstance(value, CaitlynModel):
        return value.to_wire()
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json", by_alias=True, exclude_none=True)
    if isinstance(value, Enum):
        return cast(object, value.value)
    if isinstance(value, datetime):
        return rfc3339(value)
    if isinstance(value, bytes):
        return base64.b64encode(value).decode()
    if isinstance(value, Mapping):
        return {str(k): to_wire(v) for k, v in cast(Mapping[object, object], value).items()}
    if isinstance(value, (list, tuple)):
        return [to_wire(v) for v in cast(Sequence[object], value)]
    return value


def _text(value: object) -> str:
    wire = to_wire(value)
    if isinstance(wire, bool):
        return "true" if wire else "false"
    return str(wire)


def label_text(value: object) -> str:
    """A value as a path label holds it, before escaping."""
    return _text(value)


def with_idempotency_token(spec: OperationSpec, params: Mapping[str, object]) -> dict[str, object]:
    """Fill an unset @idempotencyToken member once per call, so every retry sends the same key."""
    out = dict(params)
    for m in spec.members:
        if m.idempotency_token and out.get(m.name) is None:
            out[m.name] = str(uuid.uuid4())
    return out


def check_since(spec: OperationSpec, params: Mapping[str, object], server: str | None) -> None:
    if not server:
        return
    have = _version(server)
    if spec.since and _version(spec.since) > have:
        raise NotSupportedByServer(spec.name, spec.since, server)
    for m in spec.members:
        if m.since and params.get(m.name) is not None and _version(m.since) > have:
            raise NotSupportedByServer(f"{spec.name}.{m.wire}", m.since, server)


def unknown_operation(spec: OperationSpec, error: CaitlynError, headers: Mapping[str, str]) -> NotSupportedByServer | None:
    """An operation the server does not have (PROTOCOL.md 9): its routing answers 404 ``UNKNOWN_OPERATION`` or 405
    ``METHOD_NOT_ALLOWED``, even before the client has seen the server's version. A ``NOT_FOUND`` from an operation it
    has, or a 405 without that code (a proxy's), is not this."""
    if (error.status == 404 and error.code == "UNKNOWN_OPERATION") or (error.status == 405 and error.code == "METHOD_NOT_ALLOWED"):
        return NotSupportedByServer(spec.name, spec.since or "unknown", headers.get(API_VERSION_HEADER) or "unknown")
    return None


def _version(v: str) -> tuple[int, ...]:
    return tuple(int(p) for p in v.split("-")[0].split(".") if p.isdigit())


def build_request(
    http: httpx.Client | httpx.AsyncClient, endpoint: str, spec: OperationSpec, params: Mapping[str, object], headers: Mapping[str, str]
) -> httpx.Request:
    """The request for one attempt. The URL is absolute (``endpoint`` plus the operation's path), so the
    client's endpoint applies whatever ``http``'s own ``base_url`` is. A value that cannot be serialised is
    ``SERIALISATION_FAILED``, and a request the HTTP client cannot make ``HTTP_CLIENT_FAILED`` (PROTOCOL.md 6.3)."""
    try:
        request = _build_request(http, endpoint, spec, params, headers)
    except CaitlynError:
        raise
    except (httpx.InvalidURL, httpx.UnsupportedProtocol) as e:
        raise sdk_error("HTTP_CLIENT_FAILED", "The HTTP client could not make the request", f"{spec.name}: {e}") from e
    except (TypeError, ValueError, OverflowError) as e:
        raise sdk_error("SERIALISATION_FAILED", "The request could not be serialised", f"{spec.name}: {e}") from e
    check_ranges(spec.ranges, request, spec.errors.get(400, CaitlynError))
    return request


def _build_request(
    http: httpx.Client | httpx.AsyncClient, endpoint: str, spec: OperationSpec, params: Mapping[str, object], headers: Mapping[str, str]
) -> httpx.Request:
    path = spec.uri
    query: list[tuple[str, str | int | float | bool | None]] = []
    out_headers: dict[str, str] = dict(headers)
    body: dict[str, Any] = {}
    payload: object = None
    has_body_members = False
    filters: list[tuple[str, str]] = []
    for m in spec.members:
        if m.location == "body":
            has_body_members = True
        value = params.get(m.name)
        if value is None:
            continue
        match m.location:
            case "label":
                path = path.replace("{" + m.wire + "}", quote(_text(value), safe=""))
            case "greedy_label":
                path = path.replace("{" + m.wire + "+}", quote(_text(value), safe="/"))
            case "query":
                if isinstance(value, (list, tuple)):
                    query.extend((m.wire, _text(v)) for v in cast(Sequence[object], value))
                else:
                    query.append((m.wire, _text(value)))
            case "query_params":
                filters = query_pairs(clauses(cast(Mapping[str, Mapping[str, object]], value)))
            case "header":
                if isinstance(value, (list, tuple)):
                    out_headers[m.wire] = ", ".join(_text(v) for v in cast(Sequence[object], value))
                else:
                    out_headers[m.wire] = _text(value)
            case "body":
                body[m.wire] = to_wire(value)
            case "payload":
                payload = value
    query.extend(filters)  # after the others, in the order given (PROTOCOL.md 18)
    content = _content(payload, body, has_body_members, out_headers, spec)
    return http.build_request(spec.method, endpoint + path, params=httpx.QueryParams(query) if query else None, headers=out_headers, content=content)


def _content(payload: object, body: dict[str, Any], has_body_members: bool, out_headers: dict[str, str], spec: OperationSpec) -> bytes | None:
    """The request's body, serialised as JSON (or a payload's bytes as they are)."""
    content: bytes | None = None
    if payload is not None:
        if isinstance(payload, bytes):
            content = payload
            out_headers.setdefault("Content-Type", spec.payload_media_type or "application/octet-stream")
        else:
            content = json.dumps(to_wire(payload), separators=(",", ":")).encode()
            out_headers.setdefault("Content-Type", spec.payload_media_type or "application/json")
    elif has_body_members:
        content = json.dumps(body, separators=(",", ":")).encode()
        out_headers.setdefault("Content-Type", "application/json")
    return content


def parse_json_object(content: bytes) -> dict[str, Any]:
    if not content:
        return {}
    try:
        value = json.loads(content)
    except ValueError:
        return {}
    return cast(dict[str, Any], value) if isinstance(value, dict) else {}


def sdk_error(code: str, title: str, detail: str) -> CaitlynError:
    """An error the SDK raises itself (PROTOCOL.md 6.3): status 0. Raise it ``from`` the native error, its cause."""
    return CaitlynError(f"{code}: {detail}", status=0, code=code, title=title)


def _result_body(spec: OperationSpec, content: bytes) -> dict[str, Any]:
    """A successful response's body: a JSON object, or nothing. Anything else is ``DECODE_FAILED``."""
    if not content.strip():
        return {}
    try:
        value = json.loads(content)
    except ValueError as e:
        raise sdk_error("DECODE_FAILED", "The response could not be decoded", f"{spec.name}: the response is not JSON: {e}") from e
    if not isinstance(value, dict):
        e = TypeError(f"a JSON {type(value).__name__}, not an object")
        raise sdk_error("DECODE_FAILED", "The response could not be decoded", f"{spec.name}: the response is {e}") from e
    return cast(dict[str, Any], value)


def read_result[M: CaitlynModel](spec: OperationSpec, response: httpx.Response, result: type[M]) -> M:
    body = _result_body(spec, response.content)
    data: dict[str, Any] = dict(body)
    if spec.thing:
        # The body is the thing: its etag is the ETag header's when the body has none (PROTOCOL.md 4.2).
        etag = response.headers.get("ETag")
        if "etag" not in data and etag is not None:
            data["etag"] = etag
    else:
        for wire, header in spec.response_headers:
            value = response.headers.get(header)
            if value is not None:
                data[wire] = value
    try:
        model = result.from_wire(data)
    except (ValueError, TypeError) as e:  # pydantic's ValidationError is a ValueError
        raise sdk_error("DECODE_FAILED", "The response could not be decoded", f"{spec.name}: {e}") from e
    model._set_raw(body)  # pyright: ignore[reportPrivateUsage]
    model._set_response_metadata(  # pyright: ignore[reportPrivateUsage]
        ResponseMetadata(response.status_code, response.headers.get(REQUEST_ID_HEADER), response.headers.get(API_VERSION_HEADER))
    )
    return model


def read_error(spec: OperationSpec, response: httpx.Response) -> CaitlynError:
    """Problem details to the modelled error for this status, or to ``CaitlynError``."""
    err = error_from_problem(
        spec,
        response.status_code,
        parse_json_object(response.content),
        response.headers,
    )
    err.raw_body, err.raw_body_truncated = raw_body_of(response.content)
    return err


RAW_BODY_LIMIT = 8192
"""The most of an error body kept as ``raw_body`` (PROTOCOL.md 6.3)."""


def raw_body_of(content: bytes) -> tuple[str, bool]:
    """An error body as text: whole up to 8 KiB, else its first 8 KiB cut back to a character boundary, and
    whether it was cut."""
    if len(content) <= RAW_BODY_LIMIT:
        return content.decode("utf-8", errors="replace"), False
    end = RAW_BODY_LIMIT
    while end > 0 and content[end] & 0xC0 == 0x80:  # never split a UTF-8 sequence
        end -= 1
    return content[:end].decode("utf-8", errors="replace"), True


def error_from_problem(
    spec: OperationSpec, status: int, body: Mapping[str, Any], headers: Mapping[str, str] | None = None
) -> CaitlynError:
    headers = headers or {}
    if not status:
        # An SSE failure event has no HTTP status of its own, so its body's status chooses the class. A
        # response's status is always the HTTP status, whatever the body says (PROTOCOL.md 6.3).
        body_status = body.get("status")
        if isinstance(body_status, int) and not isinstance(body_status, bool):
            status = body_status
    cls = spec.errors.get(status, CaitlynError) if status else CaitlynError
    code = str(body.get("code") or f"HTTP_{status}")
    title = str(body.get("title") or "")
    detail = body.get("detail")
    request_id = body.get("requestId") or headers.get(REQUEST_ID_HEADER)
    message = f"{status} {code}: {title}" + (f" ({detail})" if detail else "")
    err = cls(
        message,
        status=status,
        code=code,
        title=title,
        detail=str(detail) if detail is not None else None,
        type=_str_or_none(body.get("type")),
        errors=_field_errors(body.get("errors")),
        request_id=str(request_id) if request_id else None,
        retry_after_seconds=parse_retry_after(headers.get("Retry-After")),
        raw=body,
    )
    for attr, where, wire in cls.members:
        value = headers.get(wire) if where == "header" else body.get(wire)
        if value is not None:
            setattr(err, attr, _member_value(cls, attr, value))
    return err


@functools.cache
def _member_adapter(cls: type[CaitlynError], attr: str) -> pydantic.TypeAdapter[Any] | None:
    """A validator for a modelled error member's annotated type; None when the annotation cannot be resolved."""
    try:
        return pydantic.TypeAdapter(typing.get_type_hints(cls)[attr])
    except (NameError, KeyError, TypeError, pydantic.PydanticSchemaGenerationError):
        return None


def _member_value(cls: type[CaitlynError], attr: str, value: object) -> object:
    """A member beyond the problem-details fields, as its modelled type (a list of models, not of dicts). A value that
    is not that type is None, as an absent member is; it is still in the error's `raw`."""
    adapter = _member_adapter(cls, attr)
    if adapter is None:
        return value
    try:
        return adapter.validate_python(value)
    except pydantic.ValidationError:
        return None


def _field_errors(value: object) -> list[FieldError]:
    if not isinstance(value, list):
        return []
    out: list[FieldError] = []
    for e in cast(list[object], value):
        try:
            out.append(FieldError.from_wire(e))
        except pydantic.ValidationError:
            continue  # not a field error this SDK can read; still in the error's `raw`
    return out


def _str_or_none(value: object) -> str | None:
    return None if value is None else str(value)
