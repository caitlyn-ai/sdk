"""Operation descriptions the generator emits. The runtime serialises requests and reads responses
from these; generated code carries no per-operation serialisation logic."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Literal

from ._errors import CaitlynError

Location = Literal["label", "greedy_label", "query", "query_params", "header", "body", "payload"]
"""``query_params`` is the custom filters member (PROTOCOL.md 18): its ``CustomFilters`` are sent as
``filter[<field>][<operator>]`` parameters after the others."""


@dataclass(frozen=True, slots=True)
class Member:
    name: str
    """Python parameter name."""
    wire: str
    """Wire name: the JSON member name, header name, query key or label name."""
    location: Location
    since: str | None = None
    idempotency_token: bool = False


@dataclass(frozen=True, slots=True)
class OperationSpec:
    name: str
    method: str
    uri: str
    code: int = 200
    members: tuple[Member, ...] = ()
    response_headers: tuple[tuple[str, str], ...] = ()
    """(model wire name, header name) for header-bound output members."""
    errors: Mapping[int, type[CaitlynError]] = field(default_factory=dict[int, type[CaitlynError]])
    retry_safe: bool = False
    """@readonly, @idempotent, or has an @idempotencyToken member."""
    since: str | None = None
    ranges: tuple[tuple[str, str, float | None, float | None], ...] = ()
    """The @range rules the request carries (PROTOCOL.md 3): ``(where, path, min, max)``, as ``_ranges`` reads them."""
    filter_rules: tuple[str, str] | None = None
    """For an operation with custom filters (PROTOCOL.md 18): the operation that reads their rules, as ``(name, uri)``,
    its labels a subset of this operation's own, filled from the call."""
    stability: str = "ga"
    streaming: bool = False
    payload_media_type: str | None = None
    thing: bool = False
    """The output is a thing (its body is the payload): the call returns it, with the ETag header as its ``etag``
    when the body has none, and the response's metadata on it."""

    def member(self, name: str) -> Member | None:
        for m in self.members:
            if m.name == name:
                return m
        return None
