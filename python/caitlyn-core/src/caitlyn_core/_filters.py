"""Custom filters (PROTOCOL.md 18): the filters a server defines for each resource, on the keys of one map member of
an operation's items (``metadata.pageType``), sent as ``filter[<field>][<operator>]=<value>``.

Before sending, the runtime checks them against the operation's filter rules, read from the server with the operation
that ``@filterable``'s ``custom.rules`` names: as the range check does (PROTOCOL.md 3), a refusal is the operation's 400
class with status 0, and nothing is sent. The rules are the only source: the SDK encodes none of the server's own value
rules. When the rules can't be read, for any reason, the call is sent unchecked and the server decides."""

from __future__ import annotations

import asyncio
import functools
import math
import re
import threading
import time
from collections.abc import Awaitable, Callable, Mapping, Sequence
from concurrent.futures import Future
from datetime import datetime
from decimal import Decimal
from typing import Any, TypeAlias, cast
from urllib.parse import quote

from ._errors import CaitlynError
from ._models import FieldError
from ._time import rfc3339

FilterValue: TypeAlias = str | int | float | bool | list[str | int | float | bool]
"""One custom filter's value: text, a number, a boolean, or a list of them (sent comma-joined)."""

CustomFilters: TypeAlias = dict[str, dict[str, FilterValue]]
"""An operation's custom filters: each key is the field's full name (``metadata.pageType``), each value the operators
used on it (``eq``, ``in``, ``startsWith``...) with their values. Sent in the order given."""

Clause = tuple[str, str, object]
"""One custom filter: ``(field, operator, value)``."""

RULES_TTL_SECONDS = 300.0
"""How long a client keeps an operation's filter rules (PROTOCOL.md 18): five minutes from when they were read."""

UNKNOWN_FILTER = "UNKNOWN_FILTER"
INVALID_FILTER_VALUE = "INVALID_FILTER_VALUE"

# Exactly the characters JavaScript's String.prototype.trim removes (PROTOCOL.md 18): not str.strip()'s set, which
# also removes U+0085 and the separators U+001C to U+001F.
_TRIM = "".join(
    chr(c)
    for c in (
        0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x20, 0xA0, 0x1680,
        *range(0x2000, 0x200B),
        0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF,
    )
)  # fmt: skip


def rules_clock() -> float:
    """The clock the rules cache's five minutes are measured on, in seconds. Replace it only in tests (set
    ``caitlyn_core._filters.rules_clock``)."""
    return time.monotonic()


def trim(s: str) -> str:
    """``s`` without the characters JavaScript's ``trim`` removes, at either end."""
    return s.strip(_TRIM)


def lower(s: str) -> str:
    """``s`` lowercased with Unicode's full mapping, for comparing letter case (PROTOCOL.md 18)."""
    return s.lower()


def clauses(filters: Mapping[str, Mapping[str, object]] | None) -> list[Clause]:
    """The custom filters as clauses, in the order given. A ``None`` value leaves its clause out, as the other SDKs
    leave out a null one."""
    if not filters:
        return []
    return [(field, op, value) for field, ops in filters.items() if ops for op, value in ops.items() if value is not None]


def number_text(n: int | float) -> str:
    """A number as the shortest decimal that reads back as the same value, never with an exponent."""
    # The int's and the float's own text, not the value's repr: a subclass's repr need not be a bare number (numpy 2's
    # float64 is "np.float64(0.5)").
    if isinstance(n, int):
        return int.__repr__(n)
    if not n:
        return "0"  # and -0.0
    text = format(Decimal(float.__repr__(n)), "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text


def _is_number(v: object) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _items(value: object) -> list[object]:
    """A value's items: a list's (a list inside it flattened, a ``None`` item left out), or the value alone."""
    if not isinstance(value, (list, tuple)):
        return [value]
    out: list[object] = []
    for v in cast(Sequence[object], value):
        if isinstance(v, (list, tuple)):
            out.extend(_items(cast(object, v)))
        elif v is not None:
            out.append(v)
    return out


def value_text(value: object) -> str:
    """A value as it is sent: text as it is, ``true``/``false``, a number by ``number_text``, a list comma-joined (a
    list inside it flattened, a ``None`` item left out)."""
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return number_text(value)
    if isinstance(value, (list, tuple)):
        return ",".join(value_text(v) for v in _items(cast(object, value)))
    if isinstance(value, datetime):
        # As every other query value writes one (PROTOCOL.md 3), and as Go and TypeScript send a time: RFC 3339, not
        # str()'s "2026-12-22 10:00:00+00:00". A date's str() is already its ISO 8601 text.
        return rfc3339(value)
    if isinstance(value, str):
        # The text itself, not str(): a (str, Enum) member's str() is its name ("PageType.GUIDE"), not its value.
        return str.__str__(value)
    return str(value)


def query_pairs(cs: Sequence[Clause]) -> list[tuple[str, str]]:
    """The query parameters the clauses are sent as, in order."""
    return [(parameter(field, op), value_text(value)) for field, op, value in cs]


def parameter(field: str, op: str) -> str:
    return f"filter[{field}][{op}]"


def _not_finite(value: object) -> bool:
    return any(isinstance(v, float) and not math.isfinite(v) for v in _items(value))


def _backticked(values: Sequence[str]) -> str:
    return ", ".join(f"`{v}`" for v in values)


def _non_ascii_letter(s: str) -> bool:
    return any(ord(c) > 127 and c.isalpha() for c in s)


@functools.lru_cache(maxsize=256)
def _pattern(source: str) -> re.Pattern[str] | None:
    try:
        return re.compile(source)
    except re.error:
        return None  # a pattern this runtime can't read: the server decides


_NOT_VALUES = (bytes, bytearray, memoryview, dict, set, frozenset)
"""Values that are no filter value: sent as text they would be their repr (``b'abc'``, ``{'a': 1}``)."""


def _value_problem(f: str, o: str, value: object) -> str | None:
    for v in _items(value):
        kind = type(v)
        if issubclass(kind, _NOT_VALUES):
            return f"`{f}[{o}]` is a {kind.__name__}; a value is a string, a number, a boolean or a list of them."
    if _not_finite(value):
        return f"`{f}[{o}]` is not a finite number."
    return None


def finite_problems(cs: Sequence[Clause]) -> list[FieldError]:
    """Values that can't be sent, refused before the rules are read: a number that is not finite, and bytes, a dict or
    a set, alone or in a list."""
    problems: list[FieldError] = []
    for f, o, v in cs:
        if (detail := _value_problem(f, o, v)) is not None:
            problems.append(FieldError(parameter=parameter(f, o), code=INVALID_FILTER_VALUE, detail=detail))
    return problems


def filter_problems(rules: Mapping[str, Any], cs: Sequence[Clause]) -> list[FieldError]:
    """Each clause the rules refuse, one field error each, in clause order (PROTOCOL.md 18)."""
    fields = cast(list[Any], rules.get("fields") or [])
    problems: list[FieldError] = []
    for field, op, value in cs:
        detail = _clause_problem(fields, field, op, value)
        if detail is not None:
            problems.append(FieldError(parameter=parameter(field, op), code=detail[0], detail=detail[1]))
    return problems


def _clause_problem(fields: list[Any], field: str, op: str, value: object) -> tuple[str, str] | None:
    entries = [cast(dict[str, Any], e) for e in fields if isinstance(e, dict)]
    f = next((e for e in entries if e.get("key") == field and e.get("custom") is True), None)
    if f is None:
        return UNKNOWN_FILTER, f"`{field}` is not a custom filter this operation accepts."
    ops = [cast(dict[str, Any], o) for o in cast(list[Any], f.get("operators") or []) if isinstance(o, dict)]
    rule = next((o for o in ops if o.get("operator") == op), None)
    if rule is None:
        return UNKNOWN_FILTER, f"`{field}` does not take the `{op}` operator; it takes {_backticked([str(o.get('operator')) for o in ops])}."
    if f.get("valueFormat") == "version" and any(_is_number(v) for v in _items(value)):
        return INVALID_FILTER_VALUE, f'`{field}` is a version: write it as text, for example "5.120", because a number loses its trailing zeros.'
    exact = rule.get("exact") is True
    text = value_text(value)
    if not exact:
        text = trim(text)
    separator = rule.get("separator")
    if isinstance(separator, str) and separator:
        parts = [p if exact else trim(p) for p in text.split(separator)]
        parts = [p for p in parts if trim(p) != ""]
        if not parts:
            return INVALID_FILTER_VALUE, f"`{field}[{op}]` needs at least one value."
    else:
        parts = [text]
    allowed = cast(list[str], rule["allowedValues"]) if isinstance(rule.get("allowedValues"), list) else None
    pattern = rule.get("pattern") if isinstance(rule.get("pattern"), str) else None
    for part in parts:
        if _passes(part, allowed, cast(str | None, pattern), exact):
            continue
        if allowed is not None:
            return INVALID_FILTER_VALUE, f"`{field}[{op}]` takes one of {_backticked(allowed)}; it is `{part}`."
        if pattern is not None:
            return INVALID_FILTER_VALUE, f"`{field}[{op}]` must match `{pattern}`; it is `{part}`."
        return INVALID_FILTER_VALUE, f"`{field}[{op}]` needs a value."
    return None


def _passes(part: str, allowed: list[str] | None, pattern: str | None, exact: bool) -> bool:
    if allowed is None and pattern is None:
        return part != ""
    if allowed is not None:
        if exact:
            if part in allowed:
                return True
        else:
            folded = lower(part)
            if any(lower(a) == folded for a in allowed):
                return True
            # Lowercasing differs between languages outside ASCII (Go's has no final sigma): the server decides.
            if _non_ascii_letter(part) or any(_non_ascii_letter(a) for a in allowed):
                return True
    if pattern is not None:
        compiled = _pattern(pattern)
        if compiled is None or compiled.fullmatch(part) is not None:
            return True
    return False


def refusal(problems: Sequence[FieldError], error: type[CaitlynError]) -> CaitlynError:
    """The 400 the server would give, raised by the SDK: status 0, one field error per refused clause."""
    codes = {p.code for p in problems}
    code = next(iter(codes)) if len(codes) == 1 else "VALIDATION_FAILED"
    if len(problems) == 1:
        detail = problems[0].detail or ""
    else:
        detail = f"{len(problems)} filters are not valid. " + " ".join(p.detail or "" for p in problems)
    return error(f"{code}: {detail}", status=0, code=code, title="The request is not valid", detail=detail, errors=list(problems))


def rules_path(uri: str, labels: Mapping[str, str], greedy: Mapping[str, str]) -> str:
    """The rules read's path, its labels filled from the call's own values, escaped as the call's own labels are."""
    path = uri
    for name, value in labels.items():
        path = path.replace("{" + name + "}", quote(value, safe=""))
    for name, value in greedy.items():
        path = path.replace("{" + name + "+}", quote(value, safe="/"))
    return path


def _typed(obj: Mapping[str, Any], name: str, kind: type | tuple[type, ...]) -> bool:
    """Whether ``obj``'s member ``name`` is absent, null, or of ``kind``."""
    v = obj.get(name)
    return v is None or isinstance(v, kind)


def _well_formed(rules: Mapping[str, Any]) -> bool:
    """Whether every member the check reads has its type: a body with one of the wrong type (an allowed value that is
    not text), a field without its operators (missing or null: the model requires them), or an empty pattern or
    separator (the model's length is at least 1) is not the rules, and the whole check is skipped, as the other SDKs
    skip it. An empty operators list is read: that field takes no operator."""
    fields = rules.get("fields")
    if not isinstance(fields, list):
        return False
    for f in cast(list[Any], fields):
        if not isinstance(f, dict):
            return False
        field = cast(dict[str, Any], f)
        if not (isinstance(field.get("key"), str) and _typed(field, "custom", bool) and _typed(field, "valueFormat", str)
                and isinstance(field.get("operators"), list)):
            return False
        for o in cast(list[Any], field["operators"]):
            if not isinstance(o, dict):
                return False
            op = cast(dict[str, Any], o)
            if not (isinstance(op.get("operator"), str) and _typed(op, "allowedValues", list) and _typed(op, "pattern", str)
                    and _typed(op, "separator", str) and _typed(op, "exact", bool)):
                return False
            if op.get("pattern") == "" or op.get("separator") == "":
                return False
            if not all(isinstance(a, str) for a in cast(list[Any], op.get("allowedValues") or [])):
                return False
    return True


def reject_json_constant(name: str) -> object:
    """``json.loads``'s ``parse_constant``: NaN, Infinity and -Infinity are not JSON, and the other cores' readers
    refuse them, so a rules body holding one is not the rules."""
    raise ValueError(f"{name} is not JSON")


def parse_rules(body: object) -> dict[str, Any] | None:
    """The rules from a response body, or None when it is not the object expected, or not well-formed."""
    if not isinstance(body, dict):
        return None
    rules = cast(dict[str, Any], body)
    return rules if _well_formed(rules) else None


def _keep(entries: dict[str, tuple[dict[str, Any], float]], path: str, rules: dict[str, Any]) -> None:
    """Keeps ``rules`` for ``path`` for five minutes, first dropping every entry that has expired, so a client that reads
    the rules of many paths doesn't keep them all. Reads in flight are kept apart, so this never touches one."""
    now = rules_clock()
    for p in [p for p, (_, expires) in entries.items() if now >= expires]:
        del entries[p]
    entries[path] = (rules, now + RULES_TTL_SECONDS)


class RulesCache:
    """A client's filter rules, by rules path, each kept five minutes from when it was read. Calls that need the same
    rules at once share one read. A read that fails is not kept. Used by the synchronous client, from any thread."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._entries: dict[str, tuple[dict[str, Any], float]] = {}
        self._reading: dict[str, Future[dict[str, Any] | None]] = {}

    def get(self, path: str, read: Callable[[], dict[str, Any] | None]) -> tuple[dict[str, Any] | None, bool]:
        """The rules, and whether they came from the cache (True) or from a read made for this call."""
        with self._lock:
            entry = self._entries.get(path)
            if entry is not None and rules_clock() < entry[1]:
                return entry[0], True
            future = self._reading.get(path)
            owner = future is None
            if future is None:
                future = Future[dict[str, Any] | None]()
                self._reading[path] = future
        if owner:
            try:
                rules = read()
            except BaseException:
                self._finish(path, future, None)
                raise
            self._finish(path, future, rules)
        return future.result(), False

    def reread(self, path: str, read: Callable[[], dict[str, Any] | None]) -> dict[str, Any] | None:
        """A fresh read, past the cache and any read in flight; it replaces the entry when it succeeds, and a read
        still in flight then no longer owns the entry (calls waiting on it keep its result)."""
        rules = read()
        if rules is not None:
            with self._lock:
                _keep(self._entries, path, rules)
                self._reading.pop(path, None)
        return rules

    def _finish(self, path: str, future: Future[dict[str, Any] | None], rules: dict[str, Any] | None) -> None:
        """Ends a first read: it keeps its rules only while the entry is still its own, so a late read can't replace
        newer rules a re-read kept meanwhile."""
        with self._lock:
            if self._reading.get(path) is future:
                del self._reading[path]
                if rules is not None:
                    _keep(self._entries, path, rules)
        future.set_result(rules)


class AsyncRulesCache:
    """``RulesCache`` for the asynchronous client, on one event loop."""

    def __init__(self) -> None:
        self._entries: dict[str, tuple[dict[str, Any], float]] = {}
        self._reading: dict[str, asyncio.Future[dict[str, Any] | None]] = {}

    async def get(self, path: str, read: Callable[[], Awaitable[dict[str, Any] | None]]) -> tuple[dict[str, Any] | None, bool]:
        entry = self._entries.get(path)
        if entry is not None and rules_clock() < entry[1]:
            return entry[0], True
        future = self._reading.get(path)
        if future is None:
            future = asyncio.get_running_loop().create_future()
            self._reading[path] = future
            try:
                rules = await read()
            except BaseException:
                self._finish(path, future, None)
                raise
            self._finish(path, future, rules)
            return rules, False
        # Shielded: a waiter that is cancelled must not cancel the read the others share.
        return await asyncio.shield(future), False

    async def reread(self, path: str, read: Callable[[], Awaitable[dict[str, Any] | None]]) -> dict[str, Any] | None:
        """As ``RulesCache.reread``."""
        rules = await read()
        if rules is not None:
            _keep(self._entries, path, rules)
            self._reading.pop(path, None)
        return rules

    def _finish(self, path: str, future: asyncio.Future[dict[str, Any] | None], rules: dict[str, Any] | None) -> None:
        """As ``RulesCache._finish``."""
        if self._reading.get(path) is future:
            del self._reading[path]
            if rules is not None:
                _keep(self._entries, path, rules)
        if not future.done():
            future.set_result(rules)
