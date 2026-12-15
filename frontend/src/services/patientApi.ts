import { ApiError, type OptionSets, type Patient, type PatientInput } from "../types";

/**
 * Thin REST client — the only place that calls fetch().
 *
 * Base URL: VITE_API_URL when set (deployed frontend pointing at the deployed
 * backend, e.g. https://api.example.com/api/v1). When unset it defaults to
 * "/api/v1", which the Vite dev server proxies to http://localhost:8000.
 */
const API_BASE = (import.meta.env.VITE_API_URL ?? "/api/v1").replace(/\/$/, "");

async function toApiError(response: Response): Promise<never> {
  let detail: { field: string; message: string }[] = [
    { field: "request", message: `Request failed (${response.status}).` },
  ];
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (Array.isArray(body?.detail)) {
      detail = body.detail as typeof detail;
    } else if (typeof body?.detail === "string") {
      detail = [{ field: "request", message: body.detail }];
    }
  } catch {
    // Non-JSON error body — keep the generic message above.
  }
  throw new ApiError(response.status, detail);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, [
      {
        field: "request",
        message: "Cannot reach the server. Is the backend running on port 8000?",
      },
    ]);
  }
  if (!response.ok) await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const patientApi = {
  list: () => request<Patient[]>("/patients"),
  get: (id: number) => request<Patient>(`/patients/${id}`),
  create: (input: PatientInput) =>
    request<Patient>("/patients", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  update: (id: number, input: PatientInput) =>
    request<Patient>(`/patients/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  remove: (id: number) =>
    request<void>(`/patients/${id}`, { method: "DELETE" }),
  discharge: (id: number) =>
    request<Patient>(`/patients/${id}/discharge`, { method: "PATCH" }),
  options: () => request<OptionSets>("/options"),
};
