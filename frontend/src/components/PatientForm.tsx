import { useEffect, useRef, useState, type FormEvent } from "react";
import Modal from "./Modal";
import { patientApi } from "../services/patientApi";
import { todayIso, validatePatient } from "../lib/validation";
import { ApiError, type OptionSets, type Patient, type PatientInput } from "../types";

type FormValues = Record<"name" | "age" | "gender" | "ward" | "department" | "doctor" | "admission_date" | "status", string>;

const BLANK: FormValues = {
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admission_date: "",
  status: "Admitted",
};

function fromPatient(p: Patient): FormValues {
  return {
    name: p.name,
    age: String(p.age),
    gender: p.gender,
    ward: p.ward,
    department: p.department,
    doctor: p.doctor,
    admission_date: p.admission_date,
    status: p.status,
  };
}

interface PatientFormProps {
  open: boolean;
  patient: Patient | null; // null = create mode
  options: OptionSets;
  onClose: () => void;
  onSaved: () => void;
  notify: (kind: "success" | "error", title: string, message?: string) => void;
}

export default function PatientForm({
  open,
  patient,
  options,
  onClose,
  onSaved,
  notify,
}: PatientFormProps) {
  const mode = patient ? "update" : "create";
  const [form, setForm] = useState<FormValues>(BLANK);
  const [errors, setErrors] = useState<Partial<FormValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setForm(patient ? fromPatient(patient) : BLANK);
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, patient]);

  const focusErrorSummary = () => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  };

  const set = (key: keyof FormValues) => (e: { target: { value: string } }) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    // 1) Frontend validation for instant feedback …
    const clientErrors = validatePatient(form as PatientInput);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors as Partial<FormValues>);
      setFormError("Please fix the highlighted fields before saving.");
      focusErrorSummary();
      return;
    }

    // 2) … then the backend re-validates and is authoritative.
    setSaving(true);
    try {
      const payload: PatientInput = {
        ...form,
        name: form.name.trim().replace(/\s+/g, " "),
        age: Number(form.age),
      };
      const saved =
        mode === "create"
          ? await patientApi.create(payload)
          : await patientApi.update(patient!.id, payload);
      notify(
        "success",
        mode === "create" ? "Patient registered" : "Record updated",
        `${saved.name} · ${saved.ward} · ${saved.department}`
      );
      onSaved();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors() as Partial<FormValues>);
        setFormError(err.detail[0]?.message ?? "The server rejected this record.");
        notify("error", "Could not save record", err.detail[0]?.message);
      } else {
        setFormError("Unexpected error. Please try again.");
        notify("error", "Could not save record", "Unexpected client error.");
      }
      focusErrorSummary();
      setSaving(false);
    }
  }

  const selectField = (
    key: keyof FormValues,
    label: string,
    placeholder: string,
    values: string[]
  ) => (
    <label className="field" key={key}>
      <span>
        {label} <span className="required">*</span>
      </span>
      <select
        id={`f-${key}`}
        value={form[key]}
        onChange={set(key)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `f-${key}-error` : undefined}
      >
        <option value="">{placeholder}</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      {errors[key] && (
        <span className="field-error" id={`f-${key}-error`} role="alert">
          {errors[key]}
        </span>
      )}
    </label>
  );

  return (
    <Modal
      open={open}
      title={mode === "create" ? "Add Patient" : "Edit Patient"}
      onClose={saving ? () => {} : onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div
            ref={errorSummaryRef}
            className="form-alert"
            role="alert"
            tabIndex={-1}
          >
            <p className="form-alert-title">{formError}</p>
            {Object.keys(errors).length > 0 && (
              <ul className="form-alert-list">
                {(Object.entries(errors) as [keyof FormValues, string | undefined][])
                  .filter(([, msg]) => Boolean(msg))
                  .map(([key, msg]) => (
                    <li key={key}>
                      <a href={`#f-${key}`}>{msg}</a>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}

        <div className="form-grid">
          <label className="field field-wide">
            <span>
              Full name <span className="required">*</span>
            </span>
            <input
              id="f-name"
              type="text"
              value={form.name}
              onChange={set("name")}
              placeholder="e.g. Rahul Sahani"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "f-name-error" : undefined}
            />
            <span className="field-hint">Letters and single spaces only</span>
            {errors.name && (
              <span className="field-error" id="f-name-error" role="alert">
                {errors.name}
              </span>
            )}
          </label>

          <label className="field">
            <span>
              Age <span className="required">*</span>
            </span>
            <input
              id="f-age"
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              value={form.age}
              onChange={set("age")}
              placeholder="0 – 120"
              aria-invalid={Boolean(errors.age)}
              aria-describedby={errors.age ? "f-age-error" : undefined}
            />
            {errors.age && (
              <span className="field-error" id="f-age-error" role="alert">
                {errors.age}
              </span>
            )}
          </label>

          {selectField("gender", "Gender", "Select gender", options.genders)}
          {selectField("ward", "Ward", "Select ward", options.wards)}
          {selectField("department", "Department", "Select department", options.departments)}
          {selectField("doctor", "Doctor", "Select doctor", options.doctors)}

          <label className="field">
            <span>
              Admission date <span className="required">*</span>
            </span>
            <input
              id="f-admission_date"
              type="date"
              max={todayIso()}
              value={form.admission_date}
              onChange={set("admission_date")}
              aria-invalid={Boolean(errors.admission_date)}
              aria-describedby={
                errors.admission_date ? "f-admission_date-error" : undefined
              }
            />
            <span className="field-hint">Today or earlier</span>
            {errors.admission_date && (
              <span className="field-error" id="f-admission_date-error" role="alert">
                {errors.admission_date}
              </span>
            )}
          </label>

          {selectField("status", "Status", "Select status", options.statuses)}
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? "Saving…" : mode === "create" ? "Save Patient" : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
