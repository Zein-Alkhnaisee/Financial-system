import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { History } from 'lucide-react';
import { Alert, Button, Stepper } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import { ApproveDistributionDialog } from '../components/ApproveDistributionDialog.tsx';
import { DistributionApprovedCard } from '../components/DistributionApprovedCard.tsx';
import { PrintableDistribution } from '../components/PrintableDistribution.tsx';
import { Step1DistributionDetails } from '../components/Step1DistributionDetails.tsx';
import { Step2IncludedShareholders } from '../components/Step2IncludedShareholders.tsx';
import { Step3PreviewShares } from '../components/Step3PreviewShares.tsx';
import { Step4ReviewApprove } from '../components/Step4ReviewApprove.tsx';
import {
  INITIAL_PROFIT_DRAFT,
  MOCK_ACTIVE_SHAREHOLDERS,
  MOCK_PREVIOUS_DISTRIBUTION,
} from '../mocks/profits.mock.ts';
import { recordDistribution } from '../mocks/distributions.mock.ts';
import type { ProfitDistributionDraft } from '../types/profits.types.ts';
import { computePreviewSummary } from '../utils/profitMath.ts';

const PREVIEW_VALIDITY_MS = 30 * 60 * 1000;

/** شاشة «توزيع أرباح جديد» متعددة الخطوات (4 خطوات + شاشة نجاح الاعتماد) */
export function NewProfitDistributionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const userName = useAuthStore((s) => s.user?.name ?? '');
  const tenantName = useAuthStore((s) => s.user?.tenantName);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfitDistributionDraft>(INITIAL_PROFIT_DRAFT);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [approved, setApproved] = useState<{ code: string; at: string } | null>(null);

  const [preview, setPreview] = useState<{ reference: string; expiresAt: number } | null>(null);
  const [previewExpired, setPreviewExpired] = useState(false);

  const stepTitle =
    step === 1
      ? t('profits.titles.included')
      : step === 2
        ? t('profits.titles.preview')
        : step === 3
          ? t('profits.titles.approve')
          : t('profits.newTitle');

  useHeaderMeta({
    title: stepTitle,
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.profits'), href: `#${PATHS.admin.profits}` },
      { label: t('profits.stepCrumb', { step: step + 1 }) },
    ],
  });

  useHeaderActions(
    useMemo(() => {
      if (step === 2) {
        return (
          <span className="rounded-full bg-success-soft px-3 py-1 text-xs/5 font-medium text-success">
            {t('profits.step3.validChip')}
          </span>
        );
      }
      return step < 2 ? (
        <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.profitHistory)}>
          <History size={15} aria-hidden="true" />
          {t('profits.step1.history')}
        </Button>
      ) : null;
    }, [step, t, navigate]),
  );

  const generatePreview = () => {
    const now = Date.now();
    setPreview({
      reference: `PV-${new Date(now).getUTCFullYear()}-${String(now % 10000).padStart(4, '0')}`,
      expiresAt: now + PREVIEW_VALIDITY_MS,
    });
    setPreviewExpired(false);
    setStep(2);
  };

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

  const approve = () => {
    // TODO: POST /admin/profits
    const code = recordDistribution({
      date: draft.distributionDate,
      method: draft.capitalMethod,
      distributed: previewSummary.allocatedToSelected,
      externalProfit: previewSummary.externalAmount,
      retained: previewSummary.totalCompanyRemainder,
      retainedPercent: String(Math.round((100 - Number(draft.distributionPercent)) * 100) / 100),
      shareholdersCount: previewSummary.selectedCount,
      approvedBy: userName,
      periodFrom: MOCK_PREVIOUS_DISTRIBUTION.date,
      periodTo: draft.distributionDate,
    });
    setApproved({ code, at: `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC` });
    setConfirmOpen(false);
  };

  if (approved) {
    return (
      <>
        <DistributionApprovedCard
          distributionCode={approved.code}
          summary={previewSummary}
          onViewDistribution={() =>
            navigate(PATHS.admin.profitHistory, { state: { code: approved.code } })
          }
          onOpenStatements={() => navigate(PATHS.admin.statements)}
          onAllDistributions={() => navigate(PATHS.admin.profitHistory)}
        />
        <PrintableDistribution
          code={approved.code}
          companyName={typeof tenantName === 'string' ? tenantName : t('common.appName')}
          approvedBy={userName}
          approvedAt={approved.at}
          draft={draft}
          summary={previewSummary}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {step < 3 && (
        <div className="rounded-md border border-border bg-surface px-4 py-3 shadow-card">
          <Stepper steps={steps} current={step} />
        </div>
      )}

      {previewExpired && <Alert tone="warning">{t('profits.step3.expired')}</Alert>}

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
          onNext={generatePreview}
        />
      )}

      {step === 2 && preview && (
        <Step3PreviewShares
          summary={previewSummary}
          draft={draft}
          reference={preview.reference}
          expiresAt={preview.expiresAt}
          onChangeCustomNote={handleChangeCustomNote}
          onBack={() => setStep(1)}
          onNext={() => {
            if (Date.now() > preview.expiresAt) {
              setPreviewExpired(true);
              setStep(1);
              return;
            }
            setStep(3);
          }}
        />
      )}

      {step === 3 && (
        <Step4ReviewApprove
          summary={previewSummary}
          onBack={() => setStep(2)}
          onApproveClick={() => setConfirmOpen(true)}
        />
      )}

      <ApproveDistributionDialog
        open={confirmOpen}
        draft={draft}
        summary={previewSummary}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={approve}
      />
    </div>
  );
}
