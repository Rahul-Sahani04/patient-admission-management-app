import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import FilterBar, { type FilterState } from "./components/FilterBar";
import PatientTable from "./components/PatientTable";
import PatientForm from "./components/PatientForm";
import DeleteDialog from "./components/DeleteDialog";
import Toast, { type ToastData } from "./components/Toast";
import { patientApi } from "./services/patientApi";
import { FALLBACK_OPTIONS } from "./lib/options";
import { ApiError, type OptionSets, type Patient } from "./types";

const EMPTY_FILTERS: FilterState = { query: "", ward: "", department: "", doctor: "" };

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
      return true;
    });
  }, [patients, filters]);

  const isFiltered =
    filters.query.trim() !== "" ||
    filters.ward !== "" ||
    filters.department !== "" ||
    filters.doctor !== "";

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

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Hospital admission desk</p>
          <h1>Patient Admission Management</h1>
          <p className="subtitle">
            Register patients, search the ledger, and track who is admitted or discharged.
          </p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate}>
          <Plus size={16} /> Add Patient
        </button>
      </header>

      <section className="summary-strip" aria-label="Census summary">
        <div>
          <span className="summary-number">{summary.total}</span>
          <span className="summary-label">Total patients</span>
        </div>
        <div>
          <span className="summary-number">{summary.admitted}</span>
          <span className="summary-label">Admitted</span>
        </div>
        <div>
          <span className="summary-number">{summary.discharged}</span>
          <span className="summary-label">Discharged</span>
        </div>
      </section>

      <FilterBar
        filters={filters}
        options={options}
        shown={filtered.length}
        total={patients.length}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
        onReset={() => setFilters(EMPTY_FILTERS)}
      />

      <main>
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

      <footer className="app-footer">
        React + TypeScript frontend · FastAPI (Python) backend · SQLite database — every
        write is validated in the browser and again by the API.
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

      <Toast toast={toast} />
    </div>
  );
}
