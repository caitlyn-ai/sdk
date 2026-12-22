"""The RFC 3339 writer every query value uses (PROTOCOL.md 3), on its own so the protocol and the custom filters share
it without importing each other."""

from __future__ import annotations

from datetime import UTC, datetime


def rfc3339(value: datetime) -> str:
    """RFC 3339 date-time with milliseconds and Z (PROTOCOL.md 3). A naive datetime is read as UTC."""
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S.") + f"{value.microsecond // 1000:03d}Z"
