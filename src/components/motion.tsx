/**
 * Motion primitives for the interactive layer (src/index.css “Motion” has the
 * matching keyframes and classes). These are the only pieces of stateful
 * animation in the app: everything else is plain CSS driven by data attributes.
 *
 * - `usePresence` keeps an element mounted long enough to play its exit
 *   animation, so popovers and dialogs leave as gracefully as they arrive.
 * - `Collapse` is the inline disclosure (0fr → 1fr grid rows) used by panels
 *   that expand in place, so opening and closing both animate.
 * - `useJustCompleted` flags the moment a step flips to done, for the one-shot
 *   completion flash on its card.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Time an element stays mounted after `open` goes false (ms). */
export const EXIT_MS = 160;

export type PresenceState = "enter" | "exit";

export interface Presence {
  /** Render the element this frame? */
  mounted: boolean;
  /** Which half of the animation to play. */
  state: PresenceState;
}

export function usePresence(open: boolean, exitMs: number = EXIT_MS): Presence {
  const [retained, setRetained] = useState(open);

  useEffect(() => {
    if (open) {
      setRetained(true);
      return;
    }
    const timer = setTimeout(() => setRetained(false), exitMs);
    return () => clearTimeout(timer);
  }, [open, exitMs]);

  return { mounted: open || retained, state: open ? "enter" : "exit" };
}

/**
 * Animated inline disclosure. The panel stays mounted (so it can animate
 * closed) and is `inert` while hidden, keeping its controls out of the tab
 * order. `id` goes on the wrapper for `aria-controls` on the toggle button.
 */
export function Collapse({
  open,
  id,
  className = "",
  children,
}: {
  open: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div id={id} data-open={open} className={`disclose ${className}`} inert={!open}>
      <div>{children}</div>
    </div>
  );
}

/** True for `ms` after `done` becomes true — drives the completion flash. */
export function useJustCompleted(done: boolean, ms = 900): boolean {
  const [flash, setFlash] = useState(false);
  const previous = useRef(done);

  useEffect(() => {
    const wasDone = previous.current;
    previous.current = done;
    if (!done) {
      // Un-ticking mid-flash leaves the flag set; clear it so the next
      // completion still triggers a render.
      setFlash(false);
      return;
    }
    if (!wasDone) setFlash(true);
  }, [done]);

  // The countdown lives on the flag itself, so StrictMode's double-run of the
  // effect above cannot strand a card in its flashing state.
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(false), ms);
    return () => clearTimeout(timer);
  }, [flash, ms]);

  return flash;
}
