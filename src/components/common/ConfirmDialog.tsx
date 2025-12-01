import React from "react";
import { Modal } from "./Modal";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  tone?: "danger" | "primary";
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  busy = false,
  tone = "primary",
}) => {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onCancel}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <button
            className="secondary-button btn-disabled"
            onClick={onCancel}
            disabled={busy}
            type="button"
          >
            Cancel
          </button>
          <button
            className={
              tone === "danger"
                ? "danger-button btn-disabled"
                : "main-button btn-disabled"
            }
            onClick={onConfirm}
            disabled={busy}
            type="button"
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </>
      }
    />
  );
};
