import { useState, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, Checkbox } from '@/ui';
import type { DistributionPreviewSummary } from '../types/profits.types.ts';

interface Step4ReviewApproveProps {
  summary: DistributionPreviewSummary;
  onBack: () => void;
  onApproveClick: () => void;
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs/5 text-text-muted">{label}</dt>
      <dd className="m-0 text-sm/5.5 font-semibold text-heading">{children}</dd>
    </div>
  );
}

/** الاعتماد النهائي (03.04): ملخص مختصر وإقرار إلزامي قبل الاعتماد */
export function Step4ReviewApprove({ summary, onBack, onApproveClick }: Step4ReviewApproveProps) {
  const { t } = useTranslation();
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
      <p className="m-0 flex items-start gap-2.5 rounded-sm border border-warning/25 bg-warning-soft px-4 py-3 text-sm/6 text-warning">
        <Lock size={16} className="mt-1 shrink-0" aria-hidden="true" />
        {t('profits.step4.finalNotice')}
      </p>

      <dl className="m-0 grid grid-cols-2 gap-3 rounded-sm bg-surface-2 px-4 py-3.5 lg:grid-cols-4">
        <Figure label={t('profits.step4.currency')}>
          <bdi dir="ltr">USD</bdi>
        </Figure>
        <Figure label={t('profits.step4.distributed')}>
          <Amount value={summary.allocatedToSelected} currency="USD" tone="profit" />
        </Figure>
        <Figure label={t('profits.step4.retained')}>
          <Amount value={summary.totalCompanyRemainder} currency="USD" tone="capital" />
        </Figure>
        <Figure label={t('profits.step4.count')}>
          <span className="text-primary-text">
            {t('profits.step4.shareholdersCount', { total: summary.selectedCount })}
          </span>
        </Figure>
      </dl>

      <div className="rounded-sm border border-border px-4 py-2">
        <Checkbox
          id="profit-final-ack"
          label={t('profits.step4.acknowledge')}
          checked={acknowledged}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAcknowledged(e.target.checked)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onBack}>
          {t('profits.step4.backToPreview')}
        </Button>
        <Button className="bg-none! bg-success! text-white!" disabled={!acknowledged} onClick={onApproveClick}>
          {t('profits.step4.approveFinal')}
        </Button>
      </div>
    </section>
  );
}
