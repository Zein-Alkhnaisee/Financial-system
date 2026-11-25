import { useCallback, useEffect, useState } from 'react';

/** عدّاد تنازلي بالثواني يعتمد على الساعة (لا يتأخر إذا تأجّل المؤقّت). `restart(n)` يعيد التشغيل */
export function useCountdown(initialSeconds = 0) {
  const [{ endsAt, now }, setClock] = useState(() => {
    const start = Date.now();
    return { endsAt: start + initialSeconds * 1000, now: start };
  });
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const running = remaining > 0;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 250);
    return () => clearInterval(id);
  }, [running, endsAt]);

  const restart = useCallback((seconds: number) => {
    const start = Date.now();
    setClock({ endsAt: start + seconds * 1000, now: start });
  }, []);

  return { remaining, running, restart };
}

/** 42 → "0:42"، 75 → "1:15" */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}
