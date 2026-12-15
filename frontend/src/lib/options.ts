/**
 * Built-in dropdown options. These mirror backend/app/options.py and are used
 * as a fallback if GET /api/v1/options is unreachable. The backend list is
 * authoritative: the API also serves it at runtime and the frontend prefers it.
 */
export const GENDERS = ["Male", "Female", "Other"] as const;
export const STATUSES = ["Admitted", "Discharged"] as const;
export const WARDS = [
  "General Ward",
  "ICU",
  "Private Ward",
  "Emergency Ward",
] as const;
export const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "General Medicine",
  "Dermatology",
  "Emergency Medicine",
] as const;
export const DOCTORS = [
  "Dr. Sharma",
  "Dr. Verma",
  "Dr. Mehta",
  "Dr. Singh",
  "Dr. Rajesh Mehta",
  "Dr. Ananya Singh",
  "Dr. Amit Kapoor",
  "Dr. Neha Malhotra",
  "Dr. Karan Joshi",
] as const;

export const OPTION_LISTS = {
  gender: GENDERS,
  status: STATUSES,
  ward: WARDS,
  department: DEPARTMENTS,
  doctor: DOCTORS,
} as const;

export type OptionKey = keyof typeof OPTION_LISTS;

export const FALLBACK_OPTIONS = {
  genders: [...GENDERS],
  statuses: [...STATUSES],
  wards: [...WARDS],
  departments: [...DEPARTMENTS],
  doctors: [...DOCTORS],
};
