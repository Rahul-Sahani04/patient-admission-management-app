"""API tests: CRUD, discharge, and backend validation rules."""

from tests.conftest import VALID_PATIENT


def create(client, **overrides):
    payload = {**VALID_PATIENT, **overrides}
    return client.post("/api/v1/patients", json=payload)


def test_create_and_get_patient(client):
    response = create(client)
    assert response.status_code == 201
    patient = response.json()
    assert patient["name"] == "Rahul Sahani"
    assert patient["status"] == "Admitted"  # default
    assert patient["admission_date"] == "2026-12-14"

    fetched = client.get(f"/api/v1/patients/{patient['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == patient["id"]


def test_list_patients_newest_admission_first(client):
    create(client, name="Older Patient", admission_date="2026-12-10")
    create(client, name="Newer Patient", admission_date="2026-12-14")
    names = [p["name"] for p in client.get("/api/v1/patients").json()]
    assert names == ["Newer Patient", "Older Patient"]


def test_update_preserves_id(client):
    patient_id = create(client).json()["id"]
    response = client.put(
        f"/api/v1/patients/{patient_id}",
        json={**VALID_PATIENT, "age": 29, "ward": "General Ward"},
    )
    assert response.status_code == 200
    assert response.json()["id"] == patient_id
    assert response.json()["age"] == 29


def test_discharge_is_idempotent(client):
    patient_id = create(client).json()["id"]
    first = client.patch(f"/api/v1/patients/{patient_id}/discharge")
    assert first.status_code == 200
    assert first.json()["status"] == "Discharged"
    second = client.patch(f"/api/v1/patients/{patient_id}/discharge")
    assert second.status_code == 200
    assert second.json()["status"] == "Discharged"


def test_delete_patient(client):
    patient_id = create(client).json()["id"]
    assert client.delete(f"/api/v1/patients/{patient_id}").status_code == 204
    assert client.get(f"/api/v1/patients/{patient_id}").status_code == 404


def test_patient_out_serializes_stored_values_outside_option_lists():
    # Rows already in the database (e.g. seeded before an option list changed)
    # must still serialize on reads; write validation stays strict (see
    # test_validation_enums_must_be_from_lists).
    from datetime import date

    from app.models import Patient
    from app.schemas import PatientOut

    patient = Patient(
        name="Seeded Patient",
        age=39,
        gender="Male",
        ward="Emergency Ward",
        department="Emergency Medicine",
        doctor="Dr. Karan Joshi",
        admission_date=date(2026, 12, 14),
        status="Admitted",
    )
    patient.id = 999  # transient instance: no DB-generated id yet
    out = PatientOut.model_validate(patient)
    assert out.department == "Emergency Medicine"
    assert out.doctor == "Dr. Karan Joshi"


def test_not_found(client):
    assert client.get("/api/v1/patients/9999").status_code == 404
    assert client.delete("/api/v1/patients/9999").status_code == 404


def test_options_endpoint(client):
    options = client.get("/api/v1/options").json()
    assert "ICU" in options["wards"]
    assert options["genders"] == ["Male", "Female", "Other"]
    # Values used by the seeded demo patients must stay valid options.
    assert "Emergency Medicine" in options["departments"]
    assert "Dr. Karan Joshi" in options["doctors"]


def field_of(response):
    return {d["field"]: d["message"] for d in response.json()["detail"]}


def test_validation_name_letters_only(client):
    for bad_name in ("", "Rahul123", "Rahul@123"):
        response = client.post(
            "/api/v1/patients", json={**VALID_PATIENT, "name": bad_name}
        )
        assert response.status_code == 422, bad_name
        assert "name" in field_of(response)


def test_validation_age_range(client):
    for bad_age in (-1, 121, "abc", 28.5):
        response = client.post(
            "/api/v1/patients", json={**VALID_PATIENT, "age": bad_age}
        )
        assert response.status_code == 422, bad_age
        assert "age" in field_of(response)


def test_validation_enums_must_be_from_lists(client):
    for field, value in [
        ("gender", "Alien"),
        ("ward", "Moon Ward"),
        ("department", "Astrology"),
        ("doctor", "Dr. Who"),
        ("status", "Gone"),
    ]:
        response = create(client, **{field: value})
        assert response.status_code == 422, (field, value)
        assert field in field_of(response)


def test_validation_admission_date(client):
    # Future date and impossible calendar date are both rejected.
    for bad_date in ("2999-01-01", "2026-02-31", "not-a-date"):
        response = create(client, admission_date=bad_date)
        assert response.status_code == 422, bad_date
        assert "admission_date" in field_of(response)


def test_validation_missing_fields(client):
    response = client.post("/api/v1/patients", json={})
    assert response.status_code == 422
    errors = field_of(response)
    for field in ("name", "age", "gender", "ward", "department", "doctor", "admission_date"):
        assert field in errors
        assert errors[field]  # clear message, not empty
