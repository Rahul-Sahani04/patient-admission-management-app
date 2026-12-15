import { OPTION_LISTS, type OptionKey } from "./options";
import type { PatientInput } from "../types";

/**
 * Frontend validation — mirrors backend/app/schemas.py exactly so the user
 * gets instant feedback. The backend always re-validates and is authoritative.
 * Returns a field -> message map (empty object means valid).
 */

const NAME_PATTERN = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date as a local YYYY-MM-DD string. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isRealPastOrTodayDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return false; // e.g. 2026-02-31 rolls over — not a real date
  }
  return value <= todayIso();
}

function isOption(field: OptionKey, value: unknown): boolean {
  return (
    typeof value === "string" &&
    (OPTION_LISTS[field] as readonly string[]).includes(value)
  );
}

const LABELS: Record<string, string> = {
  gender: "Gender",
  ward: "Ward",
  department: "Department",
  doctor: "Doctor",
};

export function validatePatient(input: PatientInput): Record<string, string> {
  const errors: Record<string, string> = {};

  const name =
    typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 150) {
    errors.name = "Name must be 150 characters or fewer.";
  } else if (!NAME_PATTERN.test(name)) {
    errors.name =
      "Name must contain alphabetic characters only, separated by single spaces.";
  }

  const rawAge = typeof input.age === "string" ? input.age.trim() : input.age;
  if (rawAge === "" || rawAge === null || rawAge === undefined) {
    errors.age = "Age is required.";
  } else if (typeof rawAge === "number" && !Number.isInteger(rawAge)) {
    errors.age = "Age must be a whole number.";
  } else if (!/^-?\d+$/.test(String(rawAge))) {
    errors.age = "Age must be a number.";
  } else {
    const age = Number(rawAge);
    if (age < 0 || age > 120) errors.age = "Age must be between 0 and 120.";
  }

  for (const field of ["gender", "ward", "department", "doctor"] as const) {
    const value = input[field];
    if (!value) {
      errors[field] = `${LABELS[field]} is required.`;
    } else if (!isOption(field, value)) {
      errors[field] = `Select a valid ${LABELS[field].toLowerCase()} option.`;
    }
  }

  if (!input.admission_date) {
    errors.admission_date = "Admission date is required.";
  } else if (!isRealPastOrTodayDate(input.admission_date)) {
    errors.admission_date =
      "Enter a valid admission date that is not in the future.";
  }

  const status = input.status ?? "Admitted";
  if (!isOption("status", status)) {
    errors.status = "Status must be Admitted or Discharged.";
  }

  return errors;
}
