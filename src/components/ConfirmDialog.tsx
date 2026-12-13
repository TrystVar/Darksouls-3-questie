/**
 * Small accessible confirmation dialog: focus trap, Escape to cancel, backdrop
 * click to cancel. Per mockup-d-dialogs, initial focus lands on the safe
 * (Cancel / Keep current) button — never on the committing one — and the
 * committing action is the last tab stop. All state changes are announced by
 * the role="dialog" + aria-modal semantics.
 */
import { useEffect, useRef, type ReactNode } from "react";

import { usePresence } from "./motion";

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
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Stays mounted for one exit animation after `open` goes false.
  const presence = usePresence(open);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();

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

  if (!presence.mounted) return null;
  // While the close animation runs the panel is neither a dialog nor reachable.
  const exiting = presence.state === "exit";

  return (
    <div
      className="dialog-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
      data-state={presence.state}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role={exiting ? undefined : "dialog"}
        aria-modal={exiting ? undefined : true}
        aria-hidden={exiting || undefined}
        inert={exiting}
        aria-labelledby={exiting ? undefined : "dialog-title"}
        className="dialog-panel card w-full max-w-md p-5 shadow-2xl"
        style={{ boxShadow: `0 12px 40px var(--shadow)` }}
      >
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        {children && <div className="mt-3 text-sm text-muted">{children}</div>}
        {/* Buttons stack on narrow screens (mockup-d-dialogs mobile): full
            width, 44px tall, committing action last. */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            className="tap act rounded-lg border border-edge px-4 sm:min-w-28"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="tap act rounded-lg px-4 font-medium sm:min-w-28"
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
