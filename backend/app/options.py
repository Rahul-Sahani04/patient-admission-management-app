"""Predefined dropdown options.

These lists are the single source of truth: the frontend renders them as
<select> options and the backend re-validates every submitted value against
them, so a client cannot save a value outside the lists by editing the request.
"""

GENDERS = ["Male", "Female", "Other"]
STATUSES = ["Admitted", "Discharged"]
WARDS = ["General Ward", "ICU", "Private Ward", "Emergency Ward"]
DEPARTMENTS = [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "General Medicine",
    "Dermatology",
    "Emergency Medicine",
]
DOCTORS = [
    "Dr. Sharma",
    "Dr. Verma",
    "Dr. Mehta",
    "Dr. Singh",
    "Dr. Rajesh Mehta",
    "Dr. Ananya Singh",
    "Dr. Amit Kapoor",
    "Dr. Neha Malhotra",
    "Dr. Karan Joshi",
]

OPTION_LISTS = {
    "gender": GENDERS,
    "status": STATUSES,
    "ward": WARDS,
    "department": DEPARTMENTS,
    "doctor": DOCTORS,
}


def get_options() -> dict:
    return {
        "genders": list(GENDERS),
        "statuses": list(STATUSES),
        "wards": list(WARDS),
        "departments": list(DEPARTMENTS),
        "doctors": list(DOCTORS),
    }
