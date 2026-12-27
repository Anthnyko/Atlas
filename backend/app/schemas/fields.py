"""Shared input rules. Use them for data coming in, not for responses, so rows
saved before a rule existed can still be read."""

from typing import Annotated

from pydantic import AfterValidator, Field, StringConstraints

MAX_POSTGRES_INTEGER = 2_147_483_647
MAX_BCRYPT_BYTES = 72


def reject_nul(value: str) -> str:
    # PostgreSQL text columns and bcrypt both fail on NUL characters.
    if "\0" in value:
        raise ValueError("must not contain NUL characters")
    return value


def reject_blank(value: str) -> str:
    if not value.strip():
        raise ValueError("must not be blank")
    return value


def fits_bcrypt(value: str) -> str:
    # bcrypt silently ignores everything after 72 bytes.
    if len(value.encode("utf-8")) > MAX_BCRYPT_BYTES:
        raise ValueError(f"must be at most {MAX_BCRYPT_BYTES} bytes")
    return value


NoNul = AfterValidator(reject_nul)
DatabaseId = Annotated[int, Field(ge=1, le=MAX_POSTGRES_INTEGER)]

DeckName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200), NoNul
]
DeckDescription = Annotated[str, StringConstraints(max_length=2_000), NoNul]
TagName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50), NoNul
]
# Card text keeps its whitespace, because cards can hold indented code.
CardText = Annotated[
    str, StringConstraints(max_length=10_000), NoNul, AfterValidator(reject_blank)
]
SearchQuery = Annotated[str, StringConstraints(max_length=200), NoNul]

NewPassword = Annotated[
    str, StringConstraints(min_length=8), NoNul, AfterValidator(fits_bcrypt)
]
# Looser than NewPassword so accounts made under the old rules can still log in.
LoginPassword = Annotated[str, StringConstraints(max_length=1_000), NoNul]
