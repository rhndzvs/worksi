"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  confirmDisabled?: boolean;
  error?: string | null;
  tone?: "danger" | "primary";
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel = "Cancel",
  pending = false,
  confirmDisabled = false,
  error,
  tone = "danger",
}: ConfirmDialogProps) {
  return (
    <Dialog
      description={description}
      footer={
        <>
          <Button
            disabled={pending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            {cancelLabel}
          </Button>
          <Button
            disabled={confirmDisabled}
            loading={pending}
            onClick={onConfirm}
            type="button"
            variant={tone === "danger" ? "destructive" : "primary"}
          >
            {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </Button>
        </>
      }
      onClose={onClose}
      open={open}
      role="alertdialog"
      title={title}
    >
      {error && (
        <p aria-live="polite" className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
