import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Alert, Button } from '@/ui';
import { dismissTwoFactorRecommendation, getTwoFactorStatus } from '../services/adminTwoFactorService.ts';

interface Props {
  email: string;
  /** «فعّل الآن»: تُغلق التوصية ثم ينتقل المستخدم لشاشة التحقق الثنائي لبدء الربط */
  onEnable: () => void;
  /** يُستدعى بعد إغلاق التوصية نهائيًا (لمسح علم أول دخول من حالة التنقل) */
  onDismissed: () => void;
}

/**
 * توصية أول دخول: اختيارية وغير حاجبة (لا تمنع الوصول للوحة).
 * الحقيقة المرجعية هي الحالة المحفوظة للمستخدم: لا تظهر إن كان التحقق مفعّلًا أو أُغلقت التوصية من قبل.
 */
export function TwoFactorRecommendation({ email, onEnable, onDismissed }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const status = useQuery({ queryKey: ['admin', 'two-factor-status', email], queryFn: () => getTwoFactorStatus(email), retry: false });

  if (!status.data || status.data.enabled || status.data.recommendationDismissed) return null;

  async function close(afterClose: () => void) {
    if (busy) return;
    setBusy(true);
    try {
      await dismissTwoFactorRecommendation(email);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'two-factor-status', email] });
      afterClose();
    } catch {
      // تبقى التوصية ظاهرة، ويمكنه المحاولة مرة أخرى أو تجاهلها
      setBusy(false);
    }
  }

  return (
    <div className="mb-4 [&>div]:border [&>div]:border-primary/20">
      <Alert
        tone="info"
        title={t('twoFactor.recommendation.title')}
        action={
          <div className="flex flex-none flex-wrap items-center gap-2">
            <Button size="sm" disabled={busy} onClick={() => void close(onEnable)}>{t('twoFactor.recommendation.enable')}</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void close(onDismissed)}>{t('twoFactor.recommendation.skip')}</Button>
          </div>
        }
      >
        {t('twoFactor.recommendation.body')}
      </Alert>
    </div>
  );
}
