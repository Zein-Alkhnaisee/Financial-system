import { useEffect, useRef, useState } from 'react';
import { fromMinorUnits, toMinorUnits } from '@/utils';

function shouldSkipMotion(): boolean {
  if (import.meta.env.MODE === 'test') return true;
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return true;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }
  return false;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/**
 * عدّاد أرقام مالية ناعم يعتمد على BigInt بالكامل (بلا أي float أو تقريب).
 * يُرجع النص الأصلي فورًا في بيئة الاختبار أو عند تفعيل «تقليل الحركة».
 */
export function useAnimatedAmount(value: string, enabled: boolean, durationMs = 620): string {
  const skip = !enabled || shouldSkipMotion();
  const [frame, setFrame] = useState<{ target: string; display: string }>(() => ({
    target: value,
    display: value,
  }));
  const prevMinorRef = useRef<bigint>(0n);

  useEffect(() => {
    if (skip) return undefined;

    const raw = String(value ?? '0').trim();
    const isNeg = raw.startsWith('-');
    const unsigned = isNeg || raw.startsWith('+') ? raw.slice(1) : raw;
    const targetMinor = toMinorUnits(unsigned) * (isNeg ? -1n : 1n);
    const startMinor = prevMinorRef.current;

    if (targetMinor === startMinor) return undefined;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      if (progress >= 1) {
        prevMinorRef.current = targetMinor;
        setFrame({ target: value, display: value });
        return;
      }
      const easedScaled = BigInt(Math.round(easeOutExpo(progress) * 1000));
      const currentMinor = startMinor + ((targetMinor - startMinor) * easedScaled) / 1000n;
      const neg = currentMinor < 0n;
      const absMinor = neg ? -currentMinor : currentMinor;
      const formatted = (neg ? '-' : '') + fromMinorUnits(absMinor);
      setFrame({ target: value, display: formatted });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevMinorRef.current = targetMinor;
    };
  }, [value, skip, durationMs]);

  if (skip) return value;
  return frame.target === value ? frame.display : value;
}

/** عدّاد أعداد صحيحة ناعم لمؤشرات الـ KPI غير المالية (عدد المساهمين، الإيداعات، الطلبات) */
export function useAnimatedInteger(value: number, enabled = true, durationMs = 540): number {
  const skip = !enabled || shouldSkipMotion() || !Number.isFinite(value);
  const [frame, setFrame] = useState<{ target: number; display: number }>(() => ({
    target: value,
    display: value,
  }));
  const prevRef = useRef<number>(0);

  useEffect(() => {
    if (skip) return undefined;
    const from = prevRef.current;
    if (from === value) return undefined;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      if (progress >= 1) {
        prevRef.current = value;
        setFrame({ target: value, display: value });
        return;
      }
      const current = Math.round(from + (value - from) * easeOutExpo(progress));
      setFrame({ target: value, display: current });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevRef.current = value;
    };
  }, [value, skip, durationMs]);

  if (skip) return value;
  return frame.target === value ? frame.display : value;
}
