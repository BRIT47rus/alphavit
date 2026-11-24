import { useCallback, useEffect, useRef } from 'react';

export function useTimers() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);

  const clearAll = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  useEffect(() => clearAll, [clearAll]);

  return { schedule, clearAll };
}
