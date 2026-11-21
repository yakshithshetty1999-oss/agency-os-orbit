import { useMemo, useState } from "react";
export function useSort<T>(rows: T[], initial: keyof T | null = null, dirInit: "asc" | "desc" = "desc") {
  const [key, setKey] = useState<keyof T | null>(initial);
  const [dir, setDir] = useState<"asc" | "desc">(dirInit);
  const sorted = useMemo(() => {
    if (!key) return rows;
    return [...rows].sort((a, b) => {
      const x = a[key] as unknown, y = b[key] as unknown;
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return dir === "asc" ? r : -r;
    });
  }, [rows, key, dir]);
  const toggle = (k: keyof T) => { if (k === key) setDir(dir === "asc" ? "desc" : "asc"); else { setKey(k); setDir("desc"); } };
  return { sorted, key, dir, toggle };
}
