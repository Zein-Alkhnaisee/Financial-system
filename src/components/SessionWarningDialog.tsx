import { useTranslation } from 'react-i18next';
import { Button } from '@/ui';

interface Props {
  /** الثواني المتبقية */
  remaining: number;
  /** إجمالي مدة التنبيه (لرسم الحلقة) */
  total: number;
  onContinue: () => void;
  onLogout: () => void;
}

const R = 34;
const C = 2 * Math.PI * R;

/** تنبيه قرب انتهاء الجلسة: حلقة عدّ تنازلي بالثواني، «متابعة الجلسة» أو «تسجيل الخروج» */
export function SessionWarningDialog({ remaining, total, onContinue, onLogout }: Props) {
  const { t } = useTranslation();
  const progress = Math.min(1, Math.max(0, total > 0 ? remaining / total : 0));

  return (
    <div className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 backdrop-blur-sm sm:p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-warning-title"
        aria-describedby="session-warning-body"
        className="box-border flex max-h-[calc(100dvh-1.5rem)] w-full max-w-96 flex-col items-center gap-4 overflow-y-auto rounded-md border border-border bg-surface p-4 text-center text-text shadow-overlay sm:max-h-[calc(100dvh-2rem)] sm:p-6"
      >
        <div className="relative size-20">
          <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r={R} fill="none" strokeWidth="5" className="stroke-warning-soft" />
            <circle
              cx="40"
              cy="40"
              r={R}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              className="stroke-warning transition-[stroke-dashoffset] duration-1000 ease-linear"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
            <bdi dir="ltr" data-testid="session-countdown" className="text-2xl/8 font-semibold tabular-nums text-heading">
              {remaining}
            </bdi>
            <span className="text-xs/4.5 text-text-muted">{t('shareholderPortfolio.session.seconds')}</span>
          </div>
        </div>
        <h2 id="session-warning-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('shareholderPortfolio.session.title')}
        </h2>
        <p id="session-warning-body" className="m-0 text-sm/5.5 text-text-muted">
          {t('shareholderPortfolio.session.body')}
        </p>
        <div className="mt-2 flex w-full flex-col gap-2">
          <Button variant="primary" autoFocus onClick={onContinue} className="w-full justify-center">
            {t('shareholderPortfolio.session.continue')}
          </Button>
          <Button variant="ghost" onClick={onLogout} className="w-full justify-center">
            {t('shareholderPortfolio.session.logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
