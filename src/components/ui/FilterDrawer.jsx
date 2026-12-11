import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SlidersHorizontal, X } from "lucide-react";
import Button from "./Button";

/**
 * A compact filter panel for small screens. On desktop the same controls are
 * shown inline, so this component never becomes the only way to filter.
 */
export default function FilterDrawer({ open, onClose, title = "Filters", activeCount = 0, onClear, children, footer }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Depend on `open` only: parents pass inline close handlers, and re-running
  // this effect each render would refocus the panel while the user adjusts a
  // filter.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => {
      panelRef.current?.querySelector("button, input, select, a[href]")?.focus();
    }, 20);
    const onKey = (event) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[85] flex items-end justify-center sm:items-stretch sm:justify-end">
      <button
        type="button"
        aria-label="Close filters"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/40 animate-fade"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[88dvh] w-full flex-col rounded-t-[22px] border-t border-line bg-surface shadow-lift animate-rise sm:h-full sm:max-h-none sm:w-[90%] sm:max-w-sm sm:rounded-none sm:border-t-0 sm:border-l sm:animate-slide-in"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div aria-hidden="true" className="flex justify-center pt-2.5 pb-0.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-sage-strong uppercase">Refine</p>
            <h2 className="mt-0.5 flex items-center gap-2 text-[16px] font-bold text-ink">
              <SlidersHorizontal size={15} /> {title}
              {activeCount ? (
                <span className="rounded-full bg-forest px-1.5 py-0.5 text-[9.5px] font-bold text-cream">
                  {activeCount}
                </span>
              ) : null}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-muted transition-colors hover:bg-shell hover:text-ink"
            aria-label="Close filters"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        <div className="border-t border-line bg-ground/60 px-5 py-4">
          <div className="flex gap-2">
            {onClear ? (
              <Button type="button" variant="ghost" size="md" onClick={onClear}>
                Clear
              </Button>
            ) : null}
            <Button type="button" size="md" className="flex-1" onClick={onClose}>
              Show results
            </Button>
          </div>
          {footer ? <div className="mt-2 text-center text-[10px] text-muted">{footer}</div> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
