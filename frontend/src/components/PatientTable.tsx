import {
  AlertCircle,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  SearchX,
  Trash2,
  Users,
} from "lucide-react";
import { getAvatarTone, getInitials } from "../lib/avatar";
import type { Patient } from "../types";

interface PatientTableProps {
  patients: Patient[]; // already filtered
  totalCount: number;
  loading: boolean;
  error: string | null;
  isFiltered: boolean;
  dischargingId: number | null;
  onRetry: () => void;
  onResetFilters: () => void;
  onAdd: () => void;
  onEdit: (patient: Patient) => void;
  onDelete: (patient: Patient) => void;
  onDischarge: (patient: Patient) => void;
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function ActionButtons({
  patient,
  busy,
  onEdit,
  onDelete,
  onDischarge,
}: {
  patient: Patient;
  busy: boolean;
  onEdit: PatientTableProps["onEdit"];
  onDelete: PatientTableProps["onDelete"];
  onDischarge: PatientTableProps["onDischarge"];
}) {
  return (
    <div className="row-actions">
      <button
        type="button"
        className="icon-button"
        onClick={() => onEdit(patient)}
        aria-label={`Edit ${patient.name}`}
        title="Edit record"
      >
        <Pencil size={15} aria-hidden="true" />
      </button>
      {patient.status === "Admitted" ? (
        <button
          type="button"
          className="icon-button"
          onClick={() => onDischarge(patient)}
          disabled={busy}
          aria-label={`Mark ${patient.name} as discharged`}
          title="Mark as discharged"
        >
          <LogOut size={15} aria-hidden="true" />
        </button>
      ) : (
        <span
          className="icon-button is-disabled"
          role="img"
          aria-label={`${patient.name} is already discharged`}
          title="Already discharged"
        >
          <CheckCheck size={15} aria-hidden="true" />
        </span>
      )}
      <button
        type="button"
        className="icon-button danger"
        onClick={() => onDelete(patient)}
        aria-label={`Delete ${patient.name}`}
        title="Delete record"
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function PatientTable(props: PatientTableProps) {
  const { patients, totalCount, loading, error, isFiltered, dischargingId } = props;

  if (loading) {
    return (
      <section className="panel state-panel" role="status" aria-live="polite">
        <span className="state-icon">
          <Loader2 size={22} className="spin" aria-hidden="true" />
        </span>
        <p>Loading patient records…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="panel state-panel" role="alert">
        <span className="state-icon state-icon-error">
          <AlertCircle size={22} aria-hidden="true" />
        </span>
        <h3>Could not load records</h3>
        <p>{error}</p>
        <button type="button" className="button button-primary" onClick={props.onRetry}>
          Retry
        </button>
      </section>
    );
  }

  if (totalCount === 0) {
    return (
      <section className="panel state-panel">
        <span className="state-icon">
          <Users size={22} aria-hidden="true" />
        </span>
        <h3>No patients admitted yet</h3>
        <p>Register the first patient and the record will appear here.</p>
        <button type="button" className="button button-primary" onClick={props.onAdd}>
          Add Patient
        </button>
      </section>
    );
  }

  if (patients.length === 0) {
    return (
      <section className="panel state-panel">
        <span className="state-icon">
          <SearchX size={22} aria-hidden="true" />
        </span>
        <h3>No matches</h3>
        <p>No patient matches the current search and filters.</p>
        <button
          type="button"
          className="button button-primary"
          onClick={props.onResetFilters}
        >
          Reset filters
        </button>
      </section>
    );
  }

  return (
    <section className="panel table-panel" aria-label="Patient records">
      {/* Desktop / tablet: table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Patient</th>
              <th scope="col">Age</th>
              <th scope="col">Gender</th>
              <th scope="col">Ward</th>
              <th scope="col">Department</th>
              <th scope="col">Doctor</th>
              <th scope="col">Admitted</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => {
              const tone = getAvatarTone(p.name);
              return (
                <tr key={p.id}>
                  <td>
                    <div className="patient-cell">
                      <span
                        className="avatar-circle"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                        aria-hidden="true"
                      >
                        {getInitials(p.name)}
                      </span>
                      <div>
                        <strong>{p.name}</strong>
                        <span className="cell-sub">#{p.id}</span>
                      </div>
                    </div>
                  </td>
                  <td>{p.age}</td>
                  <td>{p.gender}</td>
                  <td>
                    <span className="ward-pill">{p.ward}</span>
                  </td>
                  <td>{p.department}</td>
                  <td>{p.doctor}</td>
                  <td>{formatDate(p.admission_date)}</td>
                  <td>
                    <span
                      className={`badge ${
                        p.status === "Admitted" ? "badge-admitted" : "badge-discharged"
                      }`}
                    >
                      {p.status === "Admitted" ? (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      ) : (
                        <CalendarCheck size={13} aria-hidden="true" />
                      )}
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <ActionButtons
                      patient={p}
                      busy={dischargingId === p.id}
                      onEdit={props.onEdit}
                      onDelete={props.onDelete}
                      onDischarge={props.onDischarge}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {isFiltered && <p className="table-foot">Filtered view — {patients.length} shown</p>}

      {/* Mobile: cards (same data, CSS switches visibility by width) */}
      <ul className="patient-cards">
        {patients.map((p) => {
          const tone = getAvatarTone(p.name);
          return (
            <li key={p.id} className="patient-card">
              <div className="patient-card-head">
                <div className="patient-cell">
                  <span
                    className="avatar-circle"
                    style={{ backgroundColor: tone.bg, color: tone.fg }}
                    aria-hidden="true"
                  >
                    {getInitials(p.name)}
                  </span>
                  <div>
                    <strong>{p.name}</strong>
                    <span className="cell-sub">
                      #{p.id} · {formatDate(p.admission_date)}
                    </span>
                  </div>
                </div>
                <span
                  className={`badge ${
                    p.status === "Admitted" ? "badge-admitted" : "badge-discharged"
                  }`}
                >
                  {p.status === "Admitted" ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <CalendarCheck size={13} aria-hidden="true" />
                  )}
                  {p.status}
                </span>
              </div>
            <dl className="patient-card-grid">
              <div>
                <dt>Age</dt>
                <dd>{p.age} yrs</dd>
              </div>
              <div>
                <dt>Gender</dt>
                <dd>{p.gender}</dd>
              </div>
              <div>
                <dt>Ward</dt>
                <dd>{p.ward}</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{p.department}</dd>
              </div>
              <div>
                <dt>Doctor</dt>
                <dd>{p.doctor}</dd>
              </div>
              <div>
                <dt>Admitted</dt>
                <dd>{formatDate(p.admission_date)}</dd>
              </div>
            </dl>
            <div className="patient-card-actions">
              <ActionButtons
                patient={p}
                busy={dischargingId === p.id}
                onEdit={props.onEdit}
                onDelete={props.onDelete}
                onDischarge={props.onDischarge}
              />
            </div>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
