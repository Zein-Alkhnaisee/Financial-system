import { Calendar, CheckCircle2, Percent, TriangleAlert, Users, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button } from '@/ui';
import { DialogShell } from '@/features/admin/admins/components/DialogShell';
import type { DistributionPreviewSummary, ProfitDistributionDraft } from '../types/profits.types.ts';

interface ApproveDistributionDialogProps {
  open: boolean;
  draft: ProfitDistributionDraft;
  summary: DistributionPreviewSummary;
  onCancel: () => void;
  onConfirm: () => void;
}

/** نافذة تأكيد «اعتماد التوزيع؟» بنفس تصميم نوافذ الأدمن والدعوات (DialogShell) */
export function ApproveDistributionDialog({
  open,
  draft,
  summary,
  onCancel,
  onConfirm,
}: ApproveDistributionDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogShell
      open={open}
      role="alertdialog"
      tone="success"
      headerTone="brand"
      icon={<CheckCircle2 size={22} strokeWidth={2} />}
      title={t('profits.step4.confirmTitle')}
      description={
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span>
            {draft.scope === 'all_active'
              ? t('profits.step4.allActiveCount', { count: summary.activeCount })
              : t('profits.step4.selectedCount', {
                  selected: summary.selectedCount,
                  total: summary.activeCount,
                })}
          </span>
          <span aria-hidden="true">·</span>
          <bdi dir="ltr">{draft.distributionDate}</bdi>
        </span>
      }
      onClose={onCancel}
      footer={
        <>
          <Button variant="primary" onClick={onConfirm}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {t('profits.step4.approveButton')}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        {/* بطاقة المبلغ الموزع على المساهمين */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft/45 p-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-success/25 bg-surface text-success"
              aria-hidden="true"
            >
              <Wallet size={17} strokeWidth={2} />
            </span>
            <div className="flex flex-col">
              <span className="text-xs/4.5 font-semibold text-success">
                {t('profits.step4.confirmAmountLabel')}
              </span>
              <span className="text-[11px]/4 text-text-muted">
                {t('profits.step2.allActiveDesc', { count: summary.selectedCount }).split('·')[0]}
              </span>
            </div>
          </div>
          <Amount value={summary.allocatedToSelected} currency="USD" tone="profit" size="lg" />
        </div>

        {/* بطاقة تفاصيل التوزيع وما يبقى للشركة */}
        <div className="divide-y divide-border rounded-lg border border-border bg-surface-2/50 text-xs/5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-text-muted">
              <Percent size={14} className="text-capital" aria-hidden="true" />
              {t('profits.step4.rows.companyRemainder')}
            </span>
            <Amount value={summary.totalCompanyRemainder} currency="USD" tone="capital" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-text-muted">
              <Users size={14} className="text-primary-text" aria-hidden="true" />
              {t('profits.step4.rows.included')}
            </span>
            <span className="font-semibold text-heading">
              {draft.scope === 'all_active'
                ? t('profits.step4.allActiveCount', { count: summary.activeCount })
                : t('profits.step4.selectedCount', {
                    selected: summary.selectedCount,
                    total: summary.activeCount,
                  })}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-text-muted">
              <Calendar size={14} className="text-primary-text" aria-hidden="true" />
              {t('profits.step4.rows.distributionDate')}
            </span>
            <bdi dir="ltr" className="font-semibold tabular-nums text-heading">
              {draft.distributionDate}
            </bdi>
          </div>
        </div>

        {/* تنبيه عدم إمكانية التراجع */}
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning-soft p-3">
          <TriangleAlert size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <p className="m-0 text-[13px]/5 font-medium text-text">{t('profits.step4.confirmLine2')}</p>
        </div>
      </div>
    </DialogShell>
  );
}
