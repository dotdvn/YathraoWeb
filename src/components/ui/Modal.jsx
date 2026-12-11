import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import cx from "../../lib/cx";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function Modal({ open, onClose, title, description, children, footer, size = "md", panel }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  // Keep the latest close handler in a ref. Depending on `onClose` directly
  // would re-run the effect on every parent render (most pass an inline
  // function), which resets focus and steals it while the user is typing.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const panel = panelRef.current;
    const first = panel?.querySelector("[data-autofocus]") || panel?.querySelector(FOCUSABLE);
    first?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      }
      if (event.key === "Tab" && panel) {
        const nodes = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!nodes.length) return;
        const firstNode = nodes[0];
        const lastNode = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === firstNode) {
          event.preventDefault();
          lastNode.focus();
        } else if (!event.shiftKey && document.activeElement === lastNode) {
          event.preventDefault();
          firstNode.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/45 animate-fade"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        ref={panelRef}
        className={cx(
          "relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-line bg-surface shadow-lift animate-rise sm:max-h-[92vh] sm:rounded-[14px]",
          panel && "sm:flex-row",
          size === "xl"
            ? "sm:max-w-[1040px]"
            : size === "lg"
              ? "sm:max-w-2xl"
              : size === "sm"
                ? "sm:max-w-md"
                : "sm:max-w-lg",
          panel && size === "lg" && "sm:max-w-[880px]",
        )}
      >
        {panel && <aside className="relative hidden w-[38%] shrink-0 sm:block">{panel}</aside>}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div aria-hidden="true" className="flex justify-center pt-2.5 pb-0.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="text-[16px] font-bold tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-shell hover:text-ink"
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div
            className="border-t border-line bg-ground/60 px-5 pt-4 sm:px-6"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
          >
            {footer}
          </div>
        )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
