import { useEffect, useRef } from 'react';

/** Keep the last pointer update and apply it once at the next paint. */
export function useFrameUpdate<T>(apply: (value: T) => void) {
  const latest = useRef(apply);
  const frame = useRef(0);
  const pending = useRef<{ value: T } | null>(null);
  latest.current = apply;

  function cancel() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    pending.current = null;
  }
  function flush() {
    const next = pending.current;
    cancel();
    if (next) latest.current(next.value);
  }
  function schedule(value: T) {
    pending.current = { value };
    if (!frame.current) frame.current = requestAnimationFrame(flush);
  }

  useEffect(() => cancel, []);
  return { schedule, flush, cancel };
}
