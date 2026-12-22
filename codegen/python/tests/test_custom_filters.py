"""Custom filters (PROTOCOL.md 18): every shared vector in testdata/filter-checks.json, sent through the synchronous and
the asynchronous client, and the rules cache: one read shared by concurrent calls, five minutes, a fresh read before
refusing, and no check when the rules can't be read."""

from __future__ import annotations

import asyncio
import json
import threading
from concurrent.futures import Future
from datetime import UTC, date, datetime, timedelta, timezone
from enum import Enum
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlsplit

import httpx
import pytest

import caitlyn_core._filters as filters
from caitlyn_core import AsyncClientCore, CaitlynError, ClientConfig, FieldError, Member, OperationSpec, SyncClientCore
from caitlyn_core._filters import filter_problems, lower, number_text, trim

ROOT = Path(__file__).resolve().parents[3]
VECTORS: dict[str, Any] = json.loads((ROOT / "testdata" / "filter-checks.json").read_text())
RULES_PATH = "/v3/test-things/T%2F1/filter-rules"


class ValidationError(CaitlynError):
    http_status = 400


SEARCH = OperationSpec(
    name="SearchTestThings",
    method="GET",
    uri="/v3/test-things/{thingId}/search",
    members=(Member("thing_id", "thingId", "label"), Member("q", "q", "query"), Member("filters", "", "query_params")),
    errors={400: ValidationError},
    retry_safe=True,
    filter_rules=("GetTestThingFilterRules", "/v3/test-things/{thingId}/filter-rules"),
)


class Server:
    """A fake server: the rules read answers ``rules`` (or ``status``), and every search answers 200."""

    def __init__(self, rules: dict[str, Any] | None = None, status: int = 200) -> None:
        self.rules = rules if rules is not None else VECTORS["rules"]
        self.status = status
        self.rules_reads = 0
        self.searches: list[list[tuple[str, str]]] = []
        self.gate: threading.Event | None = None

    def handle(self, request: httpx.Request) -> httpx.Response:
        if request.url.raw_path.decode().split("?")[0] == "/api" + RULES_PATH:
            self.rules_reads += 1
            if self.gate is not None:
                self.gate.wait()
            if self.status != 200:
                return httpx.Response(self.status, json={"status": self.status, "code": "NOT_FOUND", "title": "Not found"})
            return httpx.Response(200, json=self.rules)
        self.searches.append(parse_qsl(urlsplit(str(request.url)).query, keep_blank_values=True))
        return httpx.Response(200, json={"items": []})


def config() -> ClientConfig:
    return ClientConfig(endpoint="https://x.test/api", auth=httpx.Auth(), sdk_version="0", sdk_model="0", workspace="x.test")


def sync_core(server: Server) -> SyncClientCore:
    return SyncClientCore(config(), httpx.Client(transport=httpx.MockTransport(server.handle)))


def async_core(server: Server) -> AsyncClientCore:
    async def handle(request: httpx.Request) -> httpx.Response:
        return server.handle(request)

    return AsyncClientCore(config(), httpx.AsyncClient(transport=httpx.MockTransport(handle)))


def params(filters: dict[str, dict[str, object]]) -> dict[str, object]:
    return {"thing_id": "T/1", "q": "x", "filters": filters}


def as_filters(clauses: list[list[Any]]) -> dict[str, dict[str, object]]:
    out: dict[str, dict[str, object]] = {}
    for field, op, value in clauses:
        out.setdefault(field, {})[op] = value
    return out


def sent_filters(server: Server) -> list[list[str]]:
    return [[k, v] for k, v in server.searches[-1] if k.startswith("filter[")]


def refused(error: CaitlynError) -> dict[str, Any]:
    return {
        "code": error.code,
        "detail": error.detail,
        "errors": [{"parameter": e.parameter, "code": e.code, "detail": e.detail} for e in error.errors],
    }


@pytest.mark.parametrize("case", VECTORS["cases"], ids=[c["name"] for c in VECTORS["cases"]])
def test_vector_sync(case: dict[str, Any]) -> None:
    server = Server()
    core = sync_core(server)
    if "sent" in case:
        core.send(SEARCH, params(as_filters(case["filters"])))[1].finish(None)
        assert sent_filters(server) == case["sent"]
    else:
        with pytest.raises(ValidationError) as e:
            core.send(SEARCH, params(as_filters(case["filters"])))
        assert e.value.status == 0
        assert refused(e.value) == case["refused"]
        assert server.searches == []


@pytest.mark.parametrize("case", VECTORS["cases"], ids=[c["name"] for c in VECTORS["cases"]])
async def test_vector_async(case: dict[str, Any]) -> None:
    server = Server()
    core = async_core(server)
    if "sent" in case:
        (await core.send(SEARCH, params(as_filters(case["filters"]))))[1].finish(None)
        assert sent_filters(server) == case["sent"]
    else:
        with pytest.raises(ValidationError) as e:
            await core.send(SEARCH, params(as_filters(case["filters"])))
        assert refused(e.value) == case["refused"]


def test_the_trim_set_is_javascripts() -> None:
    assert trim("﻿guide　") == "guide"
    assert trim("\u0085guide") == "\u0085guide"
    assert trim("​guide") == "​guide"
    assert trim("\x1cguide") == "\x1cguide"  # str.strip() would remove it


def test_lowercase_outside_ascii() -> None:
    assert lower("ΟΔΟΣ") == "οδος"


def test_numbers_have_no_exponent() -> None:
    assert [number_text(v) for v in (3, 5.12, -0.25, 1e21, 1e-7, 5.0, -0.0, 10**25)] == [
        "3", "5.12", "-0.25", "1000000000000000000000", "0.0000001", "5", "0", "10000000000000000000000000"
    ]  # fmt: skip


def test_a_number_that_is_not_finite_is_refused_before_the_rules_are_read() -> None:
    server = Server()
    with pytest.raises(ValidationError) as e:
        sync_core(server).send(SEARCH, params({"metadata.pages": {"gt": float("nan")}}))
    assert e.value.code == "INVALID_FILTER_VALUE"
    assert e.value.errors == [FieldError(parameter="filter[metadata.pages][gt]", code="INVALID_FILTER_VALUE", detail="`metadata.pages[gt]` is not a finite number.")]
    assert server.rules_reads == 0


class _Float(float):
    def __repr__(self) -> str:
        return f"np.float64({float.__repr__(self)})"  # as numpy 2's float64 writes itself


class _Int(int):
    def __repr__(self) -> str:
        return f"np.int64({int.__repr__(self)})"

    def __str__(self) -> str:
        return repr(self)


def test_a_number_subclass_is_sent_as_its_number() -> None:
    assert [number_text(_Float(0.5)), number_text(_Float(1e21)), number_text(_Int(7))] == ["0.5", "1000000000000000000000", "7"]
    server = Server()
    sync_core(server).send(SEARCH, params({"metadata.pages": {"gt": _Float(2.5), "lte": _Int(9)}}))[1].finish(None)
    assert server.searches[-1][-2:] == [("filter[metadata.pages][gt]", "2.5"), ("filter[metadata.pages][lte]", "9")]


@pytest.mark.parametrize(
    ("value", "kind"),
    [(b"abc", "bytes"), (bytearray(b"abc"), "bytearray"), ({"a": 1}, "dict"), ({"a"}, "set"), (["guide", b"x"], "bytes")],
)
def test_bytes_a_dict_or_a_set_is_refused_before_the_rules_are_read(value: object, kind: str) -> None:
    server = Server()
    with pytest.raises(ValidationError) as e:
        sync_core(server).send(SEARCH, params({"metadata.pageType": {"eq": value}}))
    assert e.value.errors == [
        FieldError(
            parameter="filter[metadata.pageType][eq]",
            code="INVALID_FILTER_VALUE",
            detail=f"`metadata.pageType[eq]` is a {kind}; a value is a string, a number, a boolean or a list of them.",
        )
    ]
    assert server.rules_reads == 0
    assert server.searches == []


def test_no_filters_read_no_rules() -> None:
    server = Server()
    sync_core(server).send(SEARCH, {"thing_id": "T/1", "q": "x"})[1].finish(None)
    assert server.rules_reads == 0


def test_the_rules_are_kept_five_minutes(monkeypatch: pytest.MonkeyPatch) -> None:
    now = [1000.0]
    monkeypatch.setattr(filters, "rules_clock", lambda: now[0])
    server = Server()
    core = sync_core(server)
    ok = params({"metadata.title": {"eq": "a"}})
    core.send(SEARCH, ok)[1].finish(None)
    now[0] += 299
    core.send(SEARCH, ok)[1].finish(None)
    assert server.rules_reads == 1
    now[0] += 2
    core.send(SEARCH, ok)[1].finish(None)
    assert server.rules_reads == 2


def with_field(key: str) -> dict[str, Any]:
    rules: dict[str, Any] = json.loads(json.dumps(VECTORS["rules"]))
    rules["fields"].append({"key": key, "custom": True, "type": "text", "operators": [{"operator": "eq"}]})
    return rules


def test_a_refusal_on_cached_rules_reads_them_again_and_the_new_rules_replace_the_entry() -> None:
    server = Server()
    core = sync_core(server)
    core.send(SEARCH, params({"metadata.title": {"eq": "a"}}))[1].finish(None)
    server.rules = with_field("metadata.added")
    core.send(SEARCH, params({"metadata.added": {"eq": "b"}}))[1].finish(None)
    assert server.rules_reads == 2
    assert sent_filters(server) == [["filter[metadata.added][eq]", "b"]]
    core.send(SEARCH, params({"metadata.added": {"eq": "c"}}))[1].finish(None)
    assert server.rules_reads == 2  # the re-read replaced the entry


def test_a_refusal_on_rules_just_read_is_not_read_again() -> None:
    server = Server()
    with pytest.raises(ValidationError):
        sync_core(server).send(SEARCH, params({"metadata.nope": {"eq": "b"}}))
    assert server.rules_reads == 1


def test_a_refusal_still_refused_after_reading_again() -> None:
    server = Server()
    core = sync_core(server)
    core.send(SEARCH, params({"metadata.title": {"eq": "a"}}))[1].finish(None)
    with pytest.raises(ValidationError) as e:
        core.send(SEARCH, params({"metadata.nope": {"eq": "b"}}))
    assert e.value.code == "UNKNOWN_FILTER"
    assert server.rules_reads == 2


@pytest.mark.parametrize("status", [403, 404])
def test_rules_that_cant_be_read_skip_the_check_and_are_not_kept(status: int) -> None:
    server = Server(status=status)
    core = sync_core(server)
    core.send(SEARCH, params({"metadata.nope": {"eq": "b"}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.nope][eq]", "b"]]
    core.send(SEARCH, params({"metadata.nope": {"eq": "b"}}))[1].finish(None)
    assert server.rules_reads == 2


def test_a_body_that_is_not_rules_skips_the_check() -> None:
    server = Server(rules={"not": "rules"})
    sync_core(server).send(SEARCH, params({"metadata.nope": {"eq": "b"}}))[1].finish(None)
    assert len(server.searches) == 1


def test_concurrent_sync_calls_share_one_read(monkeypatch: pytest.MonkeyPatch) -> None:
    joined = threading.Condition()
    waiting = [0]

    class Counted(Future[Any]):
        def result(self, timeout: float | None = None) -> Any:
            with joined:
                waiting[0] += 1
                joined.notify_all()
            return super().result(timeout)

    monkeypatch.setattr(filters, "Future", Counted)
    server = Server()
    server.gate = threading.Event()
    core = sync_core(server)
    errors: list[BaseException] = []

    def call() -> None:
        try:
            core.send(SEARCH, params({"metadata.title": {"eq": "a"}}))[1].finish(None)
        except BaseException as e:  # pragma: no cover: reported below
            errors.append(e)

    threads = [threading.Thread(target=call) for _ in range(3)]
    for t in threads:
        t.start()
    with joined:  # the two calls that did not start the read are waiting for it
        joined.wait_for(lambda: waiting[0] >= 2)
    server.gate.set()
    for t in threads:
        t.join()
    assert errors == []
    assert server.rules_reads == 1
    assert len(server.searches) == 3


async def test_concurrent_async_calls_share_one_read(monkeypatch: pytest.MonkeyPatch) -> None:
    server = Server()
    reads = 0
    release = asyncio.Event()
    joined = asyncio.Event()
    waiting = 0
    shield = asyncio.shield

    def counted(future: asyncio.Future[Any]) -> asyncio.Future[Any]:
        nonlocal waiting
        waiting += 1
        if waiting == 2:
            joined.set()
        return shield(future)

    monkeypatch.setattr(asyncio, "shield", counted)

    async def handle(request: httpx.Request) -> httpx.Response:
        nonlocal reads
        if "filter-rules" in request.url.path:
            reads += 1
            await release.wait()
        return server.handle(request)

    core = AsyncClientCore(config(), httpx.AsyncClient(transport=httpx.MockTransport(handle)))
    calls = [asyncio.ensure_future(core.send(SEARCH, params({"metadata.title": {"eq": "a"}}))) for _ in range(3)]
    await joined.wait()  # the two calls that did not start the read are waiting for it
    release.set()
    for done in await asyncio.gather(*calls):
        done[1].finish(None)
    assert reads == 1
    assert len(server.searches) == 3


async def test_async_refusal_reads_again_and_replaces_the_entry() -> None:
    server = Server()
    core = async_core(server)
    (await core.send(SEARCH, params({"metadata.title": {"eq": "a"}})))[1].finish(None)
    server.rules = with_field("metadata.added")
    (await core.send(SEARCH, params({"metadata.added": {"eq": "b"}})))[1].finish(None)
    (await core.send(SEARCH, params({"metadata.added": {"eq": "c"}})))[1].finish(None)
    assert server.rules_reads == 2


async def test_async_rules_that_cant_be_read_skip_the_check() -> None:
    server = Server(status=404)
    (await async_core(server).send(SEARCH, params({"metadata.nope": {"eq": "b"}})))[1].finish(None)
    assert len(server.searches) == 1


def test_letter_case_outside_ascii_is_left_to_the_server() -> None:
    rules = {"fields": [{"key": "metadata.road", "custom": True, "operators": [{"operator": "eq", "allowedValues": ["οδοσ", "straße", "guide"]}]}]}
    # Lowercasing "ΟΔΟΣ" gives a final sigma, and "STRASSE" never becomes "straße": neither is refused
    assert filter_problems(rules, [("metadata.road", "eq", "ΟΔΟΣ"), ("metadata.road", "eq", "STRASSE")]) == []
    # An allowed value outside ASCII lets any value through; with only ASCII on both sides, a mismatch is refused
    ascii_only = {"fields": [{"key": "metadata.road", "custom": True, "operators": [{"operator": "eq", "allowedValues": ["guide"]}]}]}
    assert [p.code for p in filter_problems(ascii_only, [("metadata.road", "eq", "manual")])] == ["INVALID_FILTER_VALUE"]
    # A character outside ASCII that is not a letter decides nothing
    assert [p.code for p in filter_problems(ascii_only, [("metadata.road", "eq", "guide–")])] == ["INVALID_FILTER_VALUE"]


@pytest.mark.parametrize("case", VECTORS["unreadableRules"], ids=[c["name"] for c in VECTORS["unreadableRules"]])
def test_rules_that_are_not_well_formed_skip_the_whole_check(case: dict[str, Any]) -> None:
    server = Server(rules=case["rules"])
    sync_core(server).send(SEARCH, params(as_filters(case["filters"])))[1].finish(None)
    assert sent_filters(server) == case["sent"]
    assert server.rules_reads == 1


def test_a_pattern_that_cannot_compile_does_not_refuse() -> None:
    rules = {"fields": [{"key": "metadata.a", "custom": True, "operators": [{"operator": "eq", "pattern": "^[z-a]$"}]}]}
    server = Server(rules=rules)
    sync_core(server).send(SEARCH, params({"metadata.a": {"eq": "q"}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.a][eq]", "q"]]


def test_a_none_value_is_left_out() -> None:
    server = Server()
    sync_core(server).send(SEARCH, params({"metadata.title": {"eq": None}, "metadata.pageType": {"eq": "guide"}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.pageType][eq]", "guide"]]
    # Only None: nothing to check or send, so no rules are read
    only = Server()
    sync_core(only).send(SEARCH, params({"metadata.title": {"eq": None}}))[1].finish(None)
    assert only.rules_reads == 0
    assert sent_filters(only) == []


def test_a_late_first_read_does_not_overwrite_a_reread() -> None:
    cache = filters.RulesCache()
    older: dict[str, Any] = {"fields": [{"key": "metadata.a"}]}
    newer: dict[str, Any] = {"fields": [{"key": "metadata.a"}, {"key": "metadata.b"}]}
    started, release = threading.Event(), threading.Event()

    def slow() -> dict[str, Any]:
        started.set()
        release.wait()
        return older

    got: list[tuple[dict[str, Any] | None, bool]] = []
    first = threading.Thread(target=lambda: got.append(cache.get(RULES_PATH, slow)))
    first.start()
    started.wait()
    assert cache.reread(RULES_PATH, lambda: newer) is newer
    release.set()
    first.join()
    assert got == [(older, False)]  # the call that read them keeps its own rules
    assert cache.get(RULES_PATH, lambda: None) == (newer, True)


def test_keeping_rules_drops_expired_entries(monkeypatch: pytest.MonkeyPatch) -> None:
    now = [1000.0]
    monkeypatch.setattr(filters, "rules_clock", lambda: now[0])
    rules: dict[str, Any] = {"fields": []}
    cache = filters.RulesCache()
    cache.get("/old", lambda: rules)
    now[0] += 200
    cache.get("/fresh", lambda: rules)
    flying: Future[dict[str, Any] | None] = Future()
    cache._reading["/flying"] = flying  # pyright: ignore[reportPrivateUsage]
    now[0] += 100  # /old is five minutes old; /fresh is not
    cache.get("/new", lambda: rules)
    assert sorted(cache._entries) == ["/fresh", "/new"]  # pyright: ignore[reportPrivateUsage]
    assert cache._reading == {"/flying": flying}  # pyright: ignore[reportPrivateUsage]


async def test_async_keeping_rules_drops_expired_entries(monkeypatch: pytest.MonkeyPatch) -> None:
    now = [1000.0]
    monkeypatch.setattr(filters, "rules_clock", lambda: now[0])
    rules: dict[str, Any] = {"fields": []}

    async def read() -> dict[str, Any]:
        return rules

    cache = filters.AsyncRulesCache()
    await cache.get("/old", read)
    now[0] += 200
    await cache.get("/fresh", read)
    flying: asyncio.Future[dict[str, Any] | None] = asyncio.get_running_loop().create_future()
    cache._reading["/flying"] = flying  # pyright: ignore[reportPrivateUsage]
    now[0] += 100
    await cache.reread("/new", read)
    assert sorted(cache._entries) == ["/fresh", "/new"]  # pyright: ignore[reportPrivateUsage]
    assert cache._reading == {"/flying": flying}  # pyright: ignore[reportPrivateUsage]


async def test_async_a_late_first_read_does_not_overwrite_a_reread() -> None:
    cache = filters.AsyncRulesCache()
    older: dict[str, Any] = {"fields": [{"key": "metadata.a"}]}
    newer: dict[str, Any] = {"fields": [{"key": "metadata.a"}, {"key": "metadata.b"}]}
    started, release = asyncio.Event(), asyncio.Event()

    async def slow() -> dict[str, Any]:
        started.set()
        await release.wait()
        return older

    async def fresh() -> dict[str, Any]:
        return newer

    async def none() -> None:
        return None

    first = asyncio.ensure_future(cache.get(RULES_PATH, slow))
    await started.wait()
    assert await cache.reread(RULES_PATH, fresh) is newer
    release.set()
    assert await first == (older, False)
    assert await cache.get(RULES_PATH, none) == (newer, True)


@pytest.mark.parametrize("constant", ["NaN", "Infinity", "-Infinity"])
@pytest.mark.parametrize("asynchronous", [False, True])
async def test_a_rules_body_holding_nan_or_infinity_skips_the_check(asynchronous: bool, constant: str) -> None:
    # Not JSON: the other cores' readers refuse the body, so Python reads it as no rules too, and the check is skipped.
    server = Server()
    body = json.dumps(VECTORS["rules"])[:-1] + f', "extra": {constant}}}'

    def handle(request: httpx.Request) -> httpx.Response:
        if "filter-rules" in request.url.path:
            server.rules_reads += 1
            return httpx.Response(200, content=body.encode(), headers={"content-type": "application/json"})
        return server.handle(request)

    async def ahandle(request: httpx.Request) -> httpx.Response:
        return handle(request)

    if asynchronous:
        core = AsyncClientCore(config(), httpx.AsyncClient(transport=httpx.MockTransport(ahandle)))
        (await core.send(SEARCH, params({"metadata.nope": {"eq": "b"}})))[1].finish(None)
    else:
        sync = SyncClientCore(config(), httpx.Client(transport=httpx.MockTransport(handle)))
        sync.send(SEARCH, params({"metadata.nope": {"eq": "b"}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.nope][eq]", "b"]]
    assert server.rules_reads == 1


@pytest.mark.parametrize(
    ("value", "sent"),
    [
        (datetime(2026, 12, 22, 10, 0, tzinfo=UTC), "2026-12-22T10:00:00.000Z"),
        (datetime(2026, 12, 22, 23, 30, 0, 250_000, tzinfo=timezone(timedelta(hours=13))), "2026-12-22T10:30:00.250Z"),
        (datetime(2026, 12, 22, 10, 0), "2026-12-22T10:00:00.000Z"),  # naive: UTC, as every other query value reads one
        ([datetime(2026, 12, 22, 10, 0, tzinfo=UTC), "2026-12-23"], "2026-12-22T10:00:00.000Z,2026-12-23"),
        (date(2026, 12, 22), "2026-12-22"),
    ],
)
def test_a_datetime_is_sent_as_rfc_3339(value: object, sent: str) -> None:
    server = Server()
    sync_core(server).send(SEARCH, params({"metadata.title": {"eq": value}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.title][eq]", sent]]


class PageType(str, Enum):
    GUIDE = "guide"


def test_a_str_enum_member_is_sent_as_its_value() -> None:
    server = Server()
    sync_core(server).send(SEARCH, params({"metadata.pageType": {"eq": PageType.GUIDE, "in": [PageType.GUIDE, "reference"]}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.pageType][eq]", "guide"], ["filter[metadata.pageType][in]", "guide,reference"]]
    assert server.rules_reads == 1


@pytest.mark.parametrize("asynchronous", [False, True])
async def test_a_rules_body_nested_too_deeply_skips_the_check(asynchronous: bool) -> None:
    server = Server()
    deep = b"[" * 100_000 + b"]" * 100_000  # json.loads raises RecursionError, not ValueError

    def handle(request: httpx.Request) -> httpx.Response:
        if "filter-rules" in request.url.path:
            server.rules_reads += 1
            return httpx.Response(200, content=deep, headers={"content-type": "application/json"})
        return server.handle(request)

    async def ahandle(request: httpx.Request) -> httpx.Response:
        return handle(request)

    if asynchronous:
        core = AsyncClientCore(config(), httpx.AsyncClient(transport=httpx.MockTransport(ahandle)))
        (await core.send(SEARCH, params({"metadata.nope": {"eq": "b"}})))[1].finish(None)
    else:
        sync = SyncClientCore(config(), httpx.Client(transport=httpx.MockTransport(handle)))
        sync.send(SEARCH, params({"metadata.nope": {"eq": "b"}}))[1].finish(None)
    assert sent_filters(server) == [["filter[metadata.nope][eq]", "b"]]
    assert server.rules_reads == 1
