import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog, Stepper, Toast } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout';
import { Step1DistributionDetails } from '../components/Step1DistributionDetails.tsx';
import { Step2IncludedShareholders } from '../components/Step2IncludedShareholders.tsx';
import { Step3PreviewShares } from '../components/Step3PreviewShares.tsx';
import { Step4ReviewApprove } from '../components/Step4ReviewApprove.tsx';
import {
  INITIAL_PROFIT_DRAFT,
  MOCK_ACTIVE_SHAREHOLDERS,
  MOCK_PREVIOUS_DISTRIBUTION,
} from '../mocks/profits.mock.ts';
import type { ProfitDistributionDraft } from '../types/profits.types.ts';
import { computePreviewSummary } from '../utils/profitMath.ts';

/** شاشة «توزيع أرباح جديد» متعددة الخطوات (4 خطوات: البيانات، المشمولون، المعاينة، الاعتماد) */
export function NewProfitDistributionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfitDistributionDraft>(INITIAL_PROFIT_DRAFT);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [approvedNotice, setApprovedNotice] = useState(false);

  useEffect(() => {
    if (!approvedNotice) return undefined;
    const timer = window.setTimeout(() => setApprovedNotice(false), 4000);
    return () => window.clearTimeout(timer);
  }, [approvedNotice]);

  useHeaderMeta({
    title: t('profits.newTitle'),
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.profits'), href: `#${PATHS.admin.profits}` },
      { label: t('profits.newCrumb') },
    ],
  });

  const updateDraft = (patch: Partial<ProfitDistributionDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleChangeCustomNote = (shareholderId: string, note: string | null) => {
    setDraft((prev) => {
      const nextNotes = { ...prev.customNotes };
      if (note == null) {
        delete nextNotes[shareholderId];
      } else {
        nextNotes[shareholderId] = note;
      }
      return { ...prev, customNotes: nextNotes };
    });
  };

  const previewSummary = useMemo(
    () => computePreviewSummary(draft, MOCK_ACTIVE_SHAREHOLDERS),
    [draft],
  );

  const steps = [
    t('profits.steps.data'),
    t('profits.steps.included'),
    t('profits.steps.preview'),
    t('profits.steps.approve'),
  ];

  return (
    <div className="flex flex-col gap-5">
      {approvedNotice && <Toast tone="success" message={t('profits.step4.approvedToast')} />}

      <Stepper steps={steps} current={step} />

      {step === 0 && (
        <Step1DistributionDetails
          draft={draft}
          previousMeta={MOCK_PREVIOUS_DISTRIBUTION}
          onChange={updateDraft}
          onCancel={() => navigate(PATHS.admin.home)}
          onNext={() => setStep(1)}
        />
      )}

      {step === 1 && (
        <Step2IncludedShareholders
          draft={draft}
          previousMeta={MOCK_PREVIOUS_DISTRIBUTION}
          shareholders={MOCK_ACTIVE_SHAREHOLDERS}
          onChange={updateDraft}
          onBack={() => setStep(0)}
          onNext={() => setStep(2)}
        />
      )}

      {step === 2 && (
        <Step3PreviewShares
          draft={draft}
          summary={previewSummary}
          onChangeCustomNote={handleChangeCustomNote}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}

      {step === 3 && (
        <Step4ReviewApprove
          draft={draft}
          summary={previewSummary}
          onBack={() => setStep(2)}
          onApproveClick={() => setConfirmOpen(true)}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        id="confirm-profit-distribution"
        title={t('profits.step4.confirmTitle')}
        amount={previewSummary.allocatedToSelected}
        amountLabel={t('profits.step4.rows.allocatedToSelected')}
        currency="USD"
        confirmLabel={t('profits.step4.approveButton')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          setApprovedNotice(true);
        }}
      >
        {t('profits.step4.confirmBody', { count: previewSummary.selectedCount })}
      </ConfirmDialog>
    </div>
  );
}
