import type { OptionSets } from "../types";

export interface FilterState {
  query: string;
  ward: string;
  department: string;
  doctor: string;
}

interface FilterBarProps {
  filters: FilterState;
  options: OptionSets;
  shown: number;
  total: number;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}

export default function FilterBar({
  filters,
  options,
  shown,
  total,
  onChange,
  onReset,
}: FilterBarProps) {
  const isActive =
    filters.query.trim() !== "" ||
    filters.ward !== "" ||
    filters.department !== "" ||
    filters.doctor !== "";

  return (
    <section className="filters" aria-label="Search and filter patients">
      <div className="filters-grid">
        <label className="field">
          <span>Search by name</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder="Type part of a name…"
            aria-label="Search patients by name"
          />
        </label>

        <label className="field">
          <span>Ward</span>
          <select
            value={filters.ward}
            onChange={(e) => onChange({ ward: e.target.value })}
            aria-label="Filter by ward"
          >
            <option value="">Any ward</option>
            {options.wards.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Department</span>
          <select
            value={filters.department}
            onChange={(e) => onChange({ department: e.target.value })}
            aria-label="Filter by department"
          >
            <option value="">Any department</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Doctor</span>
          <select
            value={filters.doctor}
            onChange={(e) => onChange({ doctor: e.target.value })}
            aria-label="Filter by doctor"
          >
            <option value="">Any doctor</option>
            {options.doctors.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="button button-secondary reset-button"
          onClick={onReset}
          disabled={!isActive}
        >
          Reset filters
        </button>
      </div>
      <p className="filters-hint">
        Showing {shown} of {total} patients. Search is case-insensitive; filters
        combine with each other and with the search.
      </p>
    </section>
  );
}
