import { useEffect, useState } from "react";
import Modal from "./Modal";
import type { Patient } from "../types";

interface DeleteDialogProps {
  patient: Patient | null;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Confirmation dialog naming the patient; Delete stays disabled until ticked. */
export default function DeleteDialog({
  patient,
  busy,
  error,
  onCancel,
  onConfirm,
}: DeleteDialogProps) {
  const [ack, setAck] = useState(false);

  useEffect(() => {
    setAck(false);
  }, [patient?.id]);

  return (
    <Modal
      open={Boolean(patient)}
      title="Delete patient record?"
      onClose={busy ? () => {} : onCancel}
    >
      <div className="delete-body">
        <p>
          Are you sure you want to delete{" "}
          <strong>{patient?.name}</strong>? This action cannot be undone.
        </p>
        {patient && (
          <dl className="delete-summary">
            <div>
              <dt>Ward</dt>
              <dd>{patient.ward}</dd>
            </div>
            <div>
              <dt>Doctor</dt>
              <dd>{patient.doctor}</dd>
            </div>
            <div>
              <dt>Age</dt>
              <dd>{patient.age}</dd>
            </div>
            <div>
              <dt>Admitted</dt>
              <dd>{patient.admission_date}</dd>
            </div>
          </dl>
        )}
        <label className="ack-row">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
          />
          I understand this permanently removes the record.
        </label>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="modal-actions">
        <button
          type="button"
          className="button button-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={onConfirm}
          disabled={busy || !ack}
          title={ack ? "Delete permanently" : "Tick the confirmation box first"}
        >
          {busy ? "Deleting…" : "Delete Patient"}
        </button>
      </div>
    </Modal>
  );
}
