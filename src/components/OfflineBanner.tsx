import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Alert, Button } from '@/ui';

const RETRY_MS = 30_000;

function timeLabel(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * شريط انقطاع الاتصال أعلى المحتوى: يذكر وقت آخر تحديث للبيانات المعروضة،
 * ويعيد المحاولة تلقائيًا كل 30 ثانية أو يدويًا. العمليات المالية موقوفة أثناءه.
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(() => navigator.onLine);
  const [lastOnlineAt, setLastOnlineAt] = useState(() => new Date());

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => {
      setLastOnlineAt(new Date());
      setOnline(false);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const retry = () => void queryClient.refetchQueries({ type: 'active' });

  useEffect(() => {
    if (online) return undefined;
    const timer = window.setInterval(() => void queryClient.refetchQueries({ type: 'active' }), RETRY_MS);
    return () => window.clearInterval(timer);
  }, [online, queryClient]);

  if (online) return null;

  return (
    <div className="mb-4">
      <Alert
        tone="warning"
        title={t('errors.offline.title')}
        action={
          <Button variant="secondary" size="sm" onClick={retry}>
            {t('common.retry')}
          </Button>
        }
      >
        {t('errors.offline.body', { time: timeLabel(lastOnlineAt) })}
      </Alert>
    </div>
  );
}
