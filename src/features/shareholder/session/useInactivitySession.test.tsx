import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useInactivitySession } from './useInactivitySession.ts';

const setup = (onExpire = vi.fn()) => ({
  onExpire,
  ...renderHook(() => useInactivitySession({ sessionSeconds: 900, warningSeconds: 45, onExpire })),
});
const advance = (s: number) => act(() => void vi.advanceTimersByTime(s * 1000));

describe('جلسة المساهم بالخمول', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('لا تنبيه قبل آخر 45 ثانية', () => {
    const { result } = setup();
    advance(800);
    expect(result.current.warning).toBe(false);
  });

  it('يظهر التنبيه عند آخر 45 ثانية', () => {
    const { result } = setup();
    advance(856);
    expect(result.current.warning).toBe(true);
    expect(result.current.remaining).toBeLessThanOrEqual(45);
  });

  it('النشاط قبل التنبيه يجدّد المدة', () => {
    const { result } = setup();
    advance(700);
    act(() => void fireEvent.keyDown(window));
    advance(700);
    expect(result.current.warning).toBe(false);
  });

  it('النشاط أثناء التنبيه لا يجدّد؛ «متابعة» تجدّد', () => {
    const { result } = setup();
    advance(860);
    act(() => void fireEvent.pointerDown(window));
    expect(result.current.warning).toBe(true);
    act(() => result.current.extend());
    expect(result.current.warning).toBe(false);
    expect(result.current.remaining).toBe(900);
  });

  it('عند الصفر يُستدعى onExpire مرة واحدة', () => {
    const { onExpire } = setup();
    advance(905);
    advance(30);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});
