"""REST endpoints for patients. Base path: /api/v1"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Patient
from app.options import get_options
from app.schemas import PatientCreate, PatientOut, PatientUpdate

router = APIRouter(prefix="/api/v1", tags=["patients"])


def _get_patient_or_404(db: Session, patient_id: int) -> Patient:
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found."
        )
    return patient


@router.get("/options")
def list_options() -> dict:
    """Dropdown option lists consumed by the frontend selects/filters."""
    return get_options()


@router.get("/patients", response_model=list[PatientOut])
def list_patients(db: Session = Depends(get_db)) -> list[Patient]:
    """All patients, newest admission first."""
    return (
        db.query(Patient)
        .order_by(Patient.admission_date.desc(), Patient.created_at.desc())
        .all()
    )


@router.get("/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)) -> Patient:
    return _get_patient_or_404(db, patient_id)


@router.post(
    "/patients", response_model=PatientOut, status_code=status.HTTP_201_CREATED
)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db)) -> Patient:
    patient = Patient(**payload.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.put("/patients/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int, payload: PatientUpdate, db: Session = Depends(get_db)
) -> Patient:
    """Full update; the existing id is preserved."""
    patient = _get_patient_or_404(db, patient_id)
    for key, value in payload.model_dump().items():
        setattr(patient, key, value)
    db.commit()
    db.refresh(patient)
    return patient


@router.delete("/patients/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(patient_id: int, db: Session = Depends(get_db)) -> None:
    patient = _get_patient_or_404(db, patient_id)
    db.delete(patient)
    db.commit()


@router.patch("/patients/{patient_id}/discharge", response_model=PatientOut)
def discharge_patient(patient_id: int, db: Session = Depends(get_db)) -> Patient:
    """Mark a patient as Discharged. Idempotent for already-discharged rows."""
    patient = _get_patient_or_404(db, patient_id)
    if patient.status != "Discharged":
        patient.status = "Discharged"
        db.commit()
        db.refresh(patient)
    return patient
