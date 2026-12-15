"""FastAPI application entry point.

Run from the ``backend/`` directory:
    uvicorn app.main:app --reload --port 8000
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.database import init_db
from app.routes.patients import router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Patient Admission Management API", lifespan=lifespan)

# Frontend origins allowed to call this API from a browser.
# Local Vite dev server by default; override with FRONTEND_URL (comma-separated).
_default_origins = "http://localhost:5173,http://127.0.0.1:5173"
FRONTEND_ORIGINS = [
    origin.strip()
    for origin in os.getenv("FRONTEND_URL", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)

app.include_router(router)

_FIELD_LABELS = {
    "admission_date": "Admission date",
    "name": "Name",
    "age": "Age",
    "gender": "Gender",
    "ward": "Ward",
    "department": "Department",
    "doctor": "Doctor",
    "status": "Status",
}


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Turn FastAPI's default 422 body into a clear per-field shape:

    {"detail": [{"field": "age", "message": "Age must be between 0 and 120."}]}
    """
    detail = []
    for error in exc.errors():
        loc = [part for part in error["loc"] if part != "body"]
        field = str(loc[-1]) if loc else "request"
        message = error["msg"]
        if message.startswith("Value error, "):
            message = message.removeprefix("Value error, ")
        elif error["type"] == "missing":
            message = f"{_FIELD_LABELS.get(field, field)} is required."
        elif field == "age" and error["type"] in ("int_parsing", "int_type"):
            message = "Age must be a number."
        elif field == "admission_date" and "date" in error["type"]:
            message = "Enter a valid admission date that is not in the future."
        elif error["type"] == "extra_forbidden":
            message = f"Unknown field: {field}."
        detail.append({"field": field, "message": message})
    return JSONResponse(status_code=422, content={"detail": detail})


@app.get("/api/health")
def health() -> dict:
    return {"ok": True}
