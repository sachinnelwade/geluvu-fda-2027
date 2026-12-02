import { useCallback, useRef, useState } from "react";
import {
  emptyProgress,
  STORAGE_KEY,
  validateProgress,
  type Progress,
} from "./study";
const storageKey =
  new URLSearchParams(location.search).get("qa") === "1"
    ? "geluvu.study.qa.v1"
    : STORAGE_KEY;
function load() {
  try {
    const raw = localStorage.getItem(storageKey);
    return {
      value: raw ? validateProgress(JSON.parse(raw)) : emptyProgress(),
      error: "",
    };
  } catch {
    return {
      value: emptyProgress(),
      error:
        "Saved progress could not be read in this browser. Import a valid backup to restore it.",
    };
  }
}
export function useProgress() {
  const [initial] = useState(load),
    [error, setError] = useState(initial.error),
    [progress, setProgress] = useState<Progress>(initial.value);
  const current = useRef(progress);
  const update = useCallback((fn: (p: Progress) => Progress) => {
    const next = {
      ...fn(current.current),
      updatedAt: new Date().toISOString(),
    };
    current.current = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setError("");
    } catch {
      setError(
        "Browser storage is full or unavailable. Your latest work is in memory; export a backup before closing.",
      );
    }
    setProgress(next);
  }, []);
  return { progress, update, error };
}
