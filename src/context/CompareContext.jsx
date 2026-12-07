import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { readStore, writeStore } from "../lib/storage";

const KEY = "compareItems";
const LIMIT = 4;

const CompareContext = createContext(null);

/**
 * A comparison tray shared by Explore, Stays and Eat. Items are small, plain
 * records (never live prices), so the tray can survive a page change and a
 * reload without pretending to be a live quote.
 */
export function CompareProvider({ children }) {
  const [items, setItems] = useState(() => {
    const stored = readStore(KEY, []);
    return Array.isArray(stored) ? stored.filter((item) => item?.key && item?.kind).slice(0, LIMIT) : [];
  });
  const [open, setOpen] = useState(false);
  const toastRef = useRef(null);

  useEffect(() => {
    writeStore(KEY, items.slice(0, LIMIT));
  }, [items]);

  const add = useCallback((item) => {
    if (!item?.key) return;
    setItems((prev) => {
      const without = prev.filter((row) => row.key !== item.key);
      return [...without, item].slice(-LIMIT);
    });
  }, []);

  const remove = useCallback((key) => {
    setItems((prev) => prev.filter((row) => row.key !== key));
  }, []);

  const toggle = useCallback((item) => {
    if (!item?.key) return;
    setItems((prev) => {
      if (prev.some((row) => row.key === item.key)) {
        return prev.filter((row) => row.key !== item.key);
      }
      return [...prev, item].slice(-LIMIT);
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const isCompared = useCallback((key) => items.some((row) => row.key === key), [items]);

  const value = useMemo(
    () => ({
      items,
      open,
      setOpen,
      add,
      remove,
      toggle,
      clear,
      isCompared,
      limit: LIMIT,
      toastRef,
    }),
    [items, open, add, remove, toggle, clear, isCompared],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside CompareProvider");
  return ctx;
}

export const compareKey = (kind, id) => `${kind}:${id}`;
