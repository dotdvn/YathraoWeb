import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside an overlay while it is open. Tab and Shift+Tab
 * wrap around the panel, Escape closes it, and focus goes back to the control
 * that opened it. Use it together with `aria-modal` and `inert` on the page
 * behind the overlay.
 */
export default function useFocusTrap(ref, active, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return undefined;
    const panel = ref.current;
    const previous = document.activeElement;
    const nodes = () =>
      [...(panel?.querySelectorAll(FOCUSABLE) || [])].filter((el) => el.offsetParent !== null);

    const timer = setTimeout(() => {
      const first = nodes()[0] || panel;
      first?.focus();
    }, 20);

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const list = nodes();
      if (!list.length) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown, true);
      previous?.focus?.();
    };
  }, [active, ref]);
}
