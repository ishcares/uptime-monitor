import { useState, useEffect, useCallback } from 'react';
import { Target } from '../types';
import { fetchTargets, addTarget, deleteTarget } from '../api';

// ─── useTargets hook ────────────────────────────────────────────────────────
// This custom hook owns ALL the state and logic for the targets list.
// The component (App.tsx) just calls this hook and renders the data.
//
// WHY a custom hook?
//   - Separates "what data do I have" from "how do I display it"
//   - If you need this data in another component, you just call useTargets() again
//   - Makes the component much easier to read — it's just JSX, not logic
//
// HOW polling works:
//   useEffect runs after the component mounts. Inside it, we set up a setInterval
//   that re-fetches every 15 seconds. The cleanup function (the returned arrow fn)
//   clears the interval when the component unmounts — preventing memory leaks.

export function useTargets() {
  const [targets, setTargets]   = useState<Target[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [adding, setAdding]     = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // useCallback memoizes the function so it doesn't get recreated on every render.
  // This matters because we pass it as a dependency to useEffect below.
  const load = useCallback(async () => {
    try {
      const data = await fetchTargets();
      setTargets(data);
      setError(null);
    } catch {
      setError('Failed to fetch targets. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(); // fetch immediately on mount

    const interval = setInterval(load, 15_000); // then every 15s
    return () => clearInterval(interval);       // cleanup on unmount
  }, [load]);

  const add = async (name: string, url: string) => {
    setAdding(true);
    setAddError(null);
    try {
      const newTarget = await addTarget(name, url);
      setTargets(prev => [...prev, newTarget]); // optimistic update
    } catch (err: unknown) {
      // Extract the specific error message from the backend if available
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        || 'Failed to add target';
      setAddError(msg);
    } finally {
      setAdding(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await deleteTarget(id);
      setTargets(prev => prev.filter(t => t.id !== id)); // remove from local state immediately
    } catch {
      alert('Failed to delete target');
    }
  };

  return { targets, loading, error, adding, addError, add, remove, refresh: load };
}
