import { LogOut } from 'lucide-react';
import { formatClock } from '@/hooks/useCountdown';
import { PlatformButton } from './PlatformButton.tsx';

/** PA01-U: تنبيه الدقيقة الأخيرة قبل خروج مدير المنصة بالخمول */
export function PlatformSessionWarning({ remaining, idleMinutes, onContinue, onLogout }: {
  remaining: number;
  /** دقائق الخمول حتى ظهور التنبيه */
  idleMinutes: number;
  onContinue: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="rl-platform fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-[#0f2144]/48 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="platform-session-title"
        aria-describedby="platform-session-body"
        className="box-border flex max-h-full w-full max-w-110! flex-col items-center gap-4! overflow-y-auto rounded-[18px] bg-surface p-6! text-center shadow-overlay"
      >
        <span aria-hidden="true" className="inline-flex size-14 flex-none items-center justify-center rounded-full border border-danger/30 bg-danger-soft text-danger"><LogOut size={24} /></span>
        <h2 id="platform-session-title" className="m-0 text-heading">ستنتهي جلستك قريبًا</h2>
        <p id="platform-session-body" className="m-0 text-sm text-text-muted">لم تسجّل أي نشاط لمدة {idleMinutes} دقيقة. هل ترغب في متابعة جلستك قبل تسجيل الخروج التلقائي؟</p>
        <div className="w-full rounded-[14px] bg-warning-soft p-3">
          <div className="text-sm font-bold text-warning">الوقت المتبقي</div>
          <bdi dir="ltr" data-testid="session-countdown" className="text-[28px] font-bold leading-[1.45] tabular-nums text-heading">{formatClock(remaining).padStart(5, '0')}</bdi>
        </div>
        <div className="flex w-full gap-3">
          <PlatformButton autoFocus className="flex-1" onClick={onContinue}>متابعة الجلسة</PlatformButton>
          <PlatformButton variant="secondary" className="flex-1" onClick={onLogout}>تسجيل الخروج الآن</PlatformButton>
        </div>
      </div>
    </div>
  );
}
