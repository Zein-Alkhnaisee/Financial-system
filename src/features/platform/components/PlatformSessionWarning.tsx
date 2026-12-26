import { formatClock } from '@/hooks/useCountdown';
import { PlatformButton } from './PlatformButton.tsx';

const RING = 2 * Math.PI * 54;

/** PA01-U: تنبيه الدقيقة الأخيرة قبل خروج مدير المنصة بالخمول */
export function PlatformSessionWarning({ remaining, idleMinutes, onContinue, onLogout }: {
  remaining: number;
  /** دقائق الخمول حتى ظهور التنبيه */
  idleMinutes: number;
  onContinue: () => void;
  onLogout: () => void;
}) {
  return (
    // خارج إطار المنصة، فيحمل توكناتها وخلفيته بنفسه
    <div className="rl-platform">
      <div className="fixed inset-0 z-(--z-overlay) flex animate-backdrop-in items-center justify-center p-4">
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="platform-session-title"
          aria-describedby="platform-session-body"
          className="box-border flex max-h-full w-full max-w-105! animate-dialog-in flex-col items-center overflow-y-auto bg-surface text-center shadow-overlay"
        >
          <div className="relative inline-flex size-36 items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 120 120" fill="none" strokeWidth="7" className="absolute inset-0 -rotate-90">
              <circle cx="60" cy="60" r="54" className="stroke-primary-soft" />
              <circle cx="60" cy="60" r="54" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.min(1, remaining / 60))} className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear" />
            </svg>
            <span className="flex flex-col">
              <bdi dir="ltr" data-testid="session-countdown" className="text-[30px] leading-tight font-bold tabular-nums text-heading">{formatClock(remaining).padStart(5, '0')}</bdi>
              <span className="text-xs text-text-muted">الوقت المتبقي</span>
            </span>
          </div>
          <div>
            <h2 id="platform-session-title" className="m-0 text-heading">ستنتهي جلستك قريبًا</h2>
            <p id="platform-session-body" className="m-0 mt-1 text-[15px]/7 text-text-muted">لم تسجّل أي نشاط لمدة {idleMinutes} دقيقة. هل ترغب في متابعة جلستك قبل تسجيل الخروج التلقائي؟</p>
          </div>
          <div className="flex w-full gap-3">
            <PlatformButton autoFocus className="flex-1" onClick={onContinue}>متابعة الجلسة</PlatformButton>
            <PlatformButton variant="secondary" className="flex-1" onClick={onLogout}>تسجيل الخروج الآن</PlatformButton>
          </div>
        </div>
      </div>
    </div>
  );
}
