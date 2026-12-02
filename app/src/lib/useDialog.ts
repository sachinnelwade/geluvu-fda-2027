import { useEffect, useRef } from "react";
export function useDialog(onEscape: () => void) {
  const ref = useRef<HTMLDivElement>(null),
    escape = useRef(onEscape);
  escape.current = onEscape;
  useEffect(() => {
    const old = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        escape.current();
      }
      if (e.key === "Tab") {
        const scope =
          ref.current?.querySelector<HTMLElement>(".exit-card") || ref.current;
        const els = scope?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]',
        );
        if (!els?.length) return;
        const a = els[0],
          b = els[els.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === a ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      if (old instanceof HTMLElement) old.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}
