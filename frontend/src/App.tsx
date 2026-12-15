import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BedDouble,
  CheckCircle2,
  ClipboardList,
  Cross,
  Pencil,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import FilterBar, { type FilterState } from "./components/FilterBar";
import PatientTable from "./components/PatientTable";
import PatientForm from "./components/PatientForm";
import DeleteDialog from "./components/DeleteDialog";
import Toast, { type ToastData } from "./components/Toast";
import { getAvatarTone, getInitials } from "./lib/avatar";
import { patientApi } from "./services/patientApi";
import { FALLBACK_OPTIONS } from "./lib/options";
import { ApiError, type OptionSets, type Patient } from "./types";

const EMPTY_FILTERS: FilterState = {
  query: "",
  ward: "",
  department: "",
  doctor: "",
  status: "",
};

export default function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [options, setOptions] = useState<OptionSets>(FALLBACK_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState<Patient | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [dischargingId, setDischargingId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((kind: ToastData["kind"], title: string, message?: string) => {
    setToast({ kind, title, message });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPatients(await patientApi.list());
    } catch (err) {
      setLoadError(
        err instanceof ApiError
          ? err.detail[0]?.message
          : "Unexpected error while loading records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Prefer the backend's option lists; keep built-in ones if it is unreachable.
    patientApi.options().then(setOptions).catch(() => {});
  }, [load]);

  const summary = useMemo(
    () => ({
      total: patients.length,
      admitted: patients.filter((p) => p.status === "Admitted").length,
      discharged: patients.filter((p) => p.status === "Discharged").length,
    }),
    [patients]
  );

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return patients.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (filters.ward && p.ward !== filters.ward) return false;
      if (filters.department && p.department !== filters.department) return false;
      if (filters.doctor && p.doctor !== filters.doctor) return false;
      if (filters.status && p.status !== filters.status) return false;
      return true;
    });
  }, [patients, filters]);

  const isFiltered =
    filters.query.trim() !== "" ||
    filters.ward !== "" ||
    filters.department !== "" ||
    filters.doctor !== "" ||
    filters.status !== "";

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleSaved = async () => {
    setFormOpen(false);
    setEditing(null);
    await load();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await patientApi.remove(deleting.id);
      notify("success", "Patient deleted", `${deleting.name} removed.`);
      setDeleting(null);
      await load();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.detail[0]?.message : "Unexpected error while deleting.";
      setDeleteError(message ?? "Unable to delete this record.");
      notify("error", "Delete failed", message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleDischarge = async (patient: Patient) => {
    if (patient.status !== "Admitted" || dischargingId !== null) return;
    setDischargingId(patient.id);
    try {
      const updated = await patientApi.discharge(patient.id);
      // Update the UI from the API response (server-confirmed truth).
      setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      notify("success", "Patient discharged", `${patient.name} is now Discharged.`);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.detail[0]?.message : "Unexpected error while discharging.";
      notify("error", "Discharge failed", message);
      await load();
    } finally {
      setDischargingId(null);
    }
  };

  const recentAdmissions = useMemo(
    () =>
      [...patients]
        .filter((p) => p.status === "Admitted")
        .sort((a, b) => b.admission_date.localeCompare(a.admission_date) || b.id - a.id)
        .slice(0, 6),
    [patients]
  );

  return (
    <div className="workspace-layout">
      <aside className="side-rail" aria-label="Primary navigation">
        <div className="rail-top">
          <div className="rail-brand" aria-hidden="true" title="Wardline">
            <Cross size={18} />
          </div>
          <nav className="rail-nav" aria-label="Ledger quick views">
            <button
              type="button"
              className="rail-btn"
              aria-pressed={filters.status === ""}
              aria-label="All patients"
              title="All patients"
              onClick={() => setFilters((prev) => ({ ...prev, status: "" }))}
            >
              <ClipboardList size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="rail-btn"
              aria-pressed={filters.status === "Admitted"}
              aria-label="Currently admitted"
              title="Currently admitted"
              onClick={() => setFilters((prev) => ({ ...prev, status: "Admitted" }))}
            >
              <BedDouble size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="rail-btn"
              aria-pressed={filters.status === "Discharged"}
              aria-label="Discharged patients"
              title="Discharged patients"
              onClick={() => setFilters((prev) => ({ ...prev, status: "Discharged" }))}
            >
              <CheckCircle2 size={18} aria-hidden="true" />
            </button>
          </nav>
        </div>
        <button
          type="button"
          className="rail-btn"
          aria-label="Refresh patient records"
          title="Refresh patient records"
          onClick={() => void load()}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </aside>

      <div className="app-shell">
        <header className="app-header">
          <div>
            <p className="eyebrow">
              <Activity size={14} aria-hidden="true" /> Wardline admission desk
            </p>
            <h1>Patient List</h1>
            <p className="subtitle">
              Admission scheduling, ward assignments, and patient records management.
            </p>
          </div>
          <button type="button" className="button button-primary" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" /> Add Patient
          </button>
        </header>

        <section className="summary-strip" aria-label="Census summary">
          <button
            type="button"
            className="summary-card"
            aria-pressed={filters.status === ""}
            onClick={() => setFilters((prev) => ({ ...prev, status: "" }))}
          >
            <div className="summary-card-head">
              <span className="summary-icon">
                <Users size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="summary-title">Total Patients</span>
                <span className="summary-sub">All registered admissions</span>
              </div>
            </div>
            <span className="summary-number">{summary.total}</span>
          </button>

          <button
            type="button"
            className="summary-card summary-card-admitted"
            aria-pressed={filters.status === "Admitted"}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                status: prev.status === "Admitted" ? "" : "Admitted",
              }))
            }
          >
            <div className="summary-card-head">
              <span className="summary-icon">
                <BedDouble size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="summary-title">Currently Admitted</span>
                <span className="summary-sub">Active in-ward patients</span>
              </div>
            </div>
            <span className="summary-number">{summary.admitted}</span>
          </button>

          <button
            type="button"
            className="summary-card summary-card-discharged"
            aria-pressed={filters.status === "Discharged"}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                status: prev.status === "Discharged" ? "" : "Discharged",
              }))
            }
          >
            <div className="summary-card-head">
              <span className="summary-icon">
                <CheckCircle2 size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="summary-title">Discharged</span>
                <span className="summary-sub">Completed hospital stays</span>
              </div>
            </div>
            <span className="summary-number">{summary.discharged}</span>
          </button>
        </section>

        <div className="dashboard-grid">
          <main className="ledger-card">
            <div className="ledger-header">
              <h2>Patient History</h2>
              <span className="count-pill">
                {filtered.length} of {patients.length}
              </span>
            </div>

            <FilterBar
              filters={filters}
              options={options}
              shown={filtered.length}
              total={patients.length}
              onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onReset={() => setFilters(EMPTY_FILTERS)}
            />

            <PatientTable
              patients={filtered}
              totalCount={patients.length}
              loading={loading}
              error={loadError}
              isFiltered={isFiltered}
              dischargingId={dischargingId}
              onRetry={load}
              onResetFilters={() => setFilters(EMPTY_FILTERS)}
              onAdd={openCreate}
              onEdit={(p) => {
                setEditing(p);
                setFormOpen(true);
              }}
              onDelete={(p) => {
                setDeleteError(null);
                setDeleting(p);
              }}
              onDischarge={handleDischarge}
            />
          </main>

          <aside className="side-panel" aria-label="Active ward admissions">
            <div className="side-panel-header">
              <h2>Active Ward Queue</h2>
              <span className="count-pill">{summary.admitted}</span>
            </div>
            {recentAdmissions.length === 0 ? (
              <p className="recent-empty">No active admissions right now.</p>
            ) : (
              <ul className="recent-list">
                {recentAdmissions.map((p) => {
                  const tone = getAvatarTone(p.name);
                  return (
                    <li key={p.id} className="recent-item">
                      <span
                        className="avatar-circle"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                        aria-hidden="true"
                      >
                        {getInitials(p.name)}
                      </span>
                      <div className="recent-info">
                        <span className="recent-name">{p.name}</span>
                        <span className="recent-meta">
                          {p.ward} · {p.doctor}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => {
                          setEditing(p);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${p.name}`}
                        title="Edit record"
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>

        <footer className="app-footer">
          React + TypeScript frontend · FastAPI (Python) backend — every write is
          validated in the browser and again by the API.
        </footer>

        <PatientForm
          open={formOpen}
          patient={editing}
          options={options}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
          notify={notify}
        />

        <DeleteDialog
          patient={deleting}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => {
            if (!deleteBusy) setDeleting(null);
          }}
          onConfirm={confirmDelete}
        />

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </div>
  );
}
