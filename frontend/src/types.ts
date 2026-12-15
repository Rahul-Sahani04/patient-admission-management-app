export type PatientStatus = "Admitted" | "Discharged";

export interface Patient {
  id: number;
  name: string;
  age: number;
  gender: string;
  ward: string;
  department: string;
  doctor: string;
  admission_date: string; // YYYY-MM-DD
  status: PatientStatus;
  created_at?: string;
  updated_at?: string;
}

/** Payload sent to POST/PUT. Mirrors the backend Pydantic schema. */
export interface PatientInput {
  name: string;
  age: number | string;
  gender: string;
  ward: string;
  department: string;
  doctor: string;
  admission_date: string;
  status?: string;
}

export interface OptionSets {
  genders: string[];
  statuses: string[];
  wards: string[];
  departments: string[];
  doctors: string[];
}

export interface ValidationDetail {
  field: string;
  message: string;
}

/** Error thrown for non-2xx API responses; carries the backend's field errors. */
export class ApiError extends Error {
  status: number;
  detail: ValidationDetail[];

  constructor(status: number, detail: ValidationDetail[]) {
    super(detail[0]?.message ?? "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }

  /** field -> first message, for inline form errors. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const item of this.detail) {
      if (!out[item.field]) out[item.field] = item.message;
    }
    return out;
  }
}
