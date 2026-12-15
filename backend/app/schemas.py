"""Request/response schemas and the authoritative validation rules.

The same rules exist in the frontend for instant feedback, but the backend
always re-validates: anything invalid that reaches the API is rejected with
422 and a clear per-field message (see the error handler in ``main.py``).
"""

import re
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.options import OPTION_LISTS

NAME_PATTERN = re.compile(r"^[A-Za-z]+(?: [A-Za-z]+)*$")
MAX_NAME_LENGTH = 150


def _check_option(field: str, label: str, value: object) -> str:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{label} is required.")
    if value not in OPTION_LISTS[field]:
        raise ValueError(f"Select a valid {label.lower()} option.")
    return value


class _PatientFields(BaseModel):
    """Plain patient fields with no validators.

    Reads (``PatientOut``) use this directly: values already stored in the
    database must always be serialisable, even if they predate the current
    option lists, so a list request can never fail on stored data.
    """

    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., max_length=MAX_NAME_LENGTH)
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str = "Admitted"


class PatientBase(_PatientFields):
    """Write schema: every field is re-validated before anything is saved."""

    @field_validator("name", mode="before")
    @classmethod
    def _normalize_name(cls, value: object) -> object:
        if isinstance(value, str):
            # Trim and collapse repeated whitespace to single spaces.
            return " ".join(value.split())
        return value

    @field_validator("name")
    @classmethod
    def _validate_name(cls, value: str) -> str:
        if not value:
            raise ValueError("Name is required.")
        if not NAME_PATTERN.match(value):
            raise ValueError(
                "Name must contain alphabetic characters only, "
                "separated by single spaces."
            )
        return value

    @field_validator("age", mode="before")
    @classmethod
    def _validate_age(cls, value: object) -> int:
        if isinstance(value, bool):
            raise ValueError("Age must be a number.")
        if isinstance(value, float) and not value.is_integer():
            raise ValueError("Age must be a whole number.")
        if isinstance(value, str):
            text = value.strip()
            if not re.fullmatch(r"-?\d+", text):
                raise ValueError("Age must be a number.")
            value = int(text)
        if isinstance(value, int) and not 0 <= value <= 120:
            raise ValueError("Age must be between 0 and 120.")
        return value

    @field_validator("gender")
    @classmethod
    def _validate_gender(cls, value: str) -> str:
        return _check_option("gender", "Gender", value)

    @field_validator("ward")
    @classmethod
    def _validate_ward(cls, value: str) -> str:
        return _check_option("ward", "Ward", value)

    @field_validator("department")
    @classmethod
    def _validate_department(cls, value: str) -> str:
        return _check_option("department", "Department", value)

    @field_validator("doctor")
    @classmethod
    def _validate_doctor(cls, value: str) -> str:
        return _check_option("doctor", "Doctor", value)

    @field_validator("admission_date")
    @classmethod
    def _validate_admission_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError(
                "Enter a valid admission date that is not in the future."
            )
        return value

    @field_validator("status")
    @classmethod
    def _validate_status(cls, value: str) -> str:
        if value not in OPTION_LISTS["status"]:
            raise ValueError("Status must be Admitted or Discharged.")
        return value


class PatientCreate(PatientBase):
    """Payload for POST /patients (status defaults to Admitted)."""


class PatientUpdate(PatientBase):
    """Payload for PUT /patients/{id} (full update, id preserved)."""


class PatientOut(_PatientFields):
    # Read schema only: no option/format validators (see _PatientFields).
    # ``date``/``datetime`` fields are serialised to ISO strings in JSON.
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
