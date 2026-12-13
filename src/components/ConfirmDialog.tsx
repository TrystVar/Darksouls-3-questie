/**
 * Small accessible confirmation dialog: focus trap, Escape to cancel, backdrop
 * click to cancel, initial focus on the destructive/primary action. All state
 * changes are announced by the role="dialog" + aria-modal semantics.
 */
import { useEffect, useRef, type ReactNode } from "react";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Shown after the title; usually the list of consequences. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Visual tone of the confirm button. */
  tone?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      previouslyFocused?.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="card w-full max-w-md p-5 shadow-2xl"
        style={{ boxShadow: `0 12px 40px var(--shadow)` }}
      >
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        {children && <div className="mt-3 text-sm text-muted">{children}</div>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="tap rounded-lg border border-edge px-4" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="tap rounded-lg px-4 font-medium"
            style={
              tone === "danger"
                ? {
                    background: "color-mix(in oklab, var(--sev-fatal) 22%, transparent)",
                    border: "1px solid var(--sev-fatal)",
                    color: "var(--sev-fatal)",
                  }
                : {
                    background: "color-mix(in oklab, var(--ember) 22%, transparent)",
                    border: "1px solid var(--ember)",
                    color: "var(--ember)",
                  }
            }
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
