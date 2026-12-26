import { useCallback, useEffect, useRef, useState } from 'react';
import { ACTIVITY_STORAGE_KEY } from '@/store/authStore';

interface Options {
  /** مدة الجلسة بالثواني من آخر نشاط (15 دقيقة) */
  sessionSeconds: number;
  /** آخر كم ثانية تظهر فيها نافذة التنبيه (45 ثانية) */
  warningSeconds: number;
  /** يُستدعى مرة واحدة عند انتهاء الجلسة */
  onExpire: () => void;
}

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'] as const;

/**
 * جلسة المساهم بالخمول: تُجدَّد مع أي نشاط، وفي آخر `warningSeconds` تظهر نافذة التنبيه
 * (لا يجدّدها النشاط حينها؛ فقط «متابعة الجلسة»). عند الصفر يُستدعى onExpire.
 * الحساب على الساعة، لا على عدّ المؤقّتات، فلا يتأخر في تبويب خلفي.
 */
export function useInactivitySession({ sessionSeconds, warningSeconds, onExpire }: Options) {
  const [clock, setClock] = useState(() => {
    const now = Date.now();
    const saved = Number(sessionStorage.getItem(ACTIVITY_STORAGE_KEY));
    return { last: saved > 0 && saved < now ? saved : now, now };
  });
  useEffect(() => sessionStorage.setItem(ACTIVITY_STORAGE_KEY, String(clock.last)), [clock.last]);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const remaining = Math.max(0, Math.ceil(sessionSeconds - (clock.now - clock.last) / 1000));
  const warning = remaining > 0 && remaining <= warningSeconds;

  useEffect(() => {
    const id = setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onActivity = () =>
      setClock((c) => {
        const t = Date.now();
        const left = sessionSeconds - (t - c.last) / 1000;
        if (left <= warningSeconds) return c; // داخل التنبيه: لا يجدّد إلا الزر
        return t - c.last < 1000 ? c : { last: t, now: t };
      });
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
  }, [sessionSeconds, warningSeconds]);

  useEffect(() => {
    if (remaining === 0 && !expiredRef.current) {
      expiredRef.current = true;
      onExpireRef.current();
    }
  }, [remaining]);

  /** «متابعة الجلسة»: يعيد المدة كاملة. TODO: POST /auth/refresh لتجديد الجلسة في الخادم */
  const extend = useCallback(() => {
    expiredRef.current = false;
    const t = Date.now();
    setClock({ last: t, now: t });
  }, []);

  return { remaining, warning, extend };
}
