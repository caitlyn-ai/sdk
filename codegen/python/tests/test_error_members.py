"""An error's members beyond the problem-details fields are read from the body as their modelled types."""

from __future__ import annotations

import dataclasses
from typing import ClassVar

from caitlyn import _operations  # pyright: ignore[reportPrivateUsage]
from caitlyn.models import FieldError
from caitlyn_core import CaitlynError
from caitlyn_core._protocol import error_from_problem  # pyright: ignore[reportPrivateUsage]


class InUseError(CaitlynError):
    """An error shaped as the generator writes one with members of its own."""

    http_status: ClassVar[int | None] = 409
    blockers: list[FieldError] | None = None
    count: int | None = None
    members: ClassVar[tuple[tuple[str, str, str], ...]] = (("blockers", "body", "blockers"), ("count", "body", "count"))


SPEC = dataclasses.replace(_operations.UPDATE_DRAFT_VERSION, errors={409: InUseError})


def test_members_are_their_modelled_types() -> None:
    body = {"status": 409, "code": "VERSION_IN_USE", "blockers": [{"code": "IN_USE", "pointer": "/a", "extra": 1}], "count": 2}
    err = error_from_problem(SPEC, 409, body)
    assert isinstance(err, InUseError)
    assert err.count == 2
    assert err.blockers is not None and all(isinstance(b, FieldError) for b in err.blockers)
    assert (err.blockers[0].code, err.blockers[0].pointer, err.blockers[0].raw["extra"]) == ("IN_USE", "/a", 1)


def test_absent_null_or_wrong_type_is_none_and_kept_in_raw() -> None:
    err = error_from_problem(SPEC, 409, {"status": 409, "code": "VERSION_IN_USE", "blockers": None, "count": "many"})
    assert isinstance(err, InUseError)
    assert (err.blockers, err.count) == (None, None)
    assert err.raw["count"] == "many"
