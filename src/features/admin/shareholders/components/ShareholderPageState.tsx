import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { Button, EmptyState, Skeleton } from '@/ui';

interface ShareholderPageStateProps {
  isLoading: boolean;
  isError: boolean;
  isMissing: boolean;
  onRetry: () => void;
  children: ReactNode;
}

export function ShareholderPageState({
  isLoading,
  isError,
  isMissing,
  onRetry,
  children,
}: ShareholderPageStateProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <AsyncState
      isLoading={isLoading}
      isError={isError}
      isEmpty={!isLoading && isMissing}
      onRetry={onRetry}
      loadingFallback={
        <div aria-busy="true" className="flex flex-col gap-5">
          <Skeleton height={110} />
          <Skeleton height={210} />
          <Skeleton height={260} />
        </div>
      }
      empty={{
        title: t('shareholders.details.notFoundTitle'),
        description: t('shareholders.details.notFoundBody'),
        action: (
          <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
            {t('shareholders.details.backToList')}
          </Button>
        ),
      }}
    >
      {children}
    </AsyncState>
  );
}

/** حارس صلاحية لصفحات التعديل والإيداع */
export function ShareholderActionGuard({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto w-full max-w-160 rounded-md border border-border bg-surface p-6 shadow-card">
      <EmptyState title={title} description={body} />
    </div>
  );
}
