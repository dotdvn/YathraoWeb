import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { uid } from "../lib/format";
import cx from "../lib/cx";

const ToastContext = createContext(() => {});

const icons = {
  success: CheckCircle2,
  info: Info,
  error: TriangleAlert,
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    (message, tone = "success", action = null) => {
      const id = uid("toast");
      setItems((prev) => [...prev.slice(-2), { id, message, tone, action }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), action ? 7000 : 4500),
      );
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-6"
        aria-live="polite"
        role="status"
      >
        {items.map((item) => {
          const Icon = icons[item.tone] || Info;
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[10px] border border-line bg-surface px-4 py-3 text-[13px] shadow-lift animate-rise"
            >
              <Icon
                size={17}
                strokeWidth={2}
                className={cx(
                  "mt-0.5 shrink-0",
                  item.tone === "error" ? "text-terra" : item.tone === "info" ? "text-sage" : "text-forest",
                )}
              />
              <p className="flex-1 text-ink">{item.message}</p>
              {item.action?.onClick ? (
                <button
                  type="button"
                  onClick={() => {
                    item.action.onClick();
                    dismiss(item.id);
                  }}
                  className="shrink-0 rounded-[5px] border border-line px-2 py-0.5 text-[11px] font-bold text-forest transition-colors hover:border-forest hover:bg-sage-soft"
                >
                  {item.action.label || "Undo"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-muted transition-colors hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
