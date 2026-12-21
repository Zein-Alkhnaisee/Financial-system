import { useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/ui';
import { PATHS, shareholderDetailsPath } from '@/configs/paths';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { getShareholderDetails } from '../services/shareholderDetailsApi.ts';

export function useShareholderDetails() {
  const { shareholderId = '' } = useParams();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['admin', 'shareholder-details', shareholderId],
    queryFn: () => getShareholderDetails(shareholderId),
    enabled: Boolean(shareholderId),
  });
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'shareholder-details', shareholderId] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'shareholders'] }),
    ]);
  return { shareholderId, query, refresh };
}

/** صفحة فرعية من ملف المساهم: العنوان ومسار التنقل وزر «العودة لملف المساهم» */
export function useShareholderSubPage(
  title: string,
  shareholderId: string,
  name?: string,
  /** يحلّ محل زر العودة (يجب تمريره ثابتًا) */
  actions?: ReactNode,
) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useHeaderMeta(
    useMemo(
      () => ({
        title,
        breadcrumb: [
          { label: t('nav.shareholders'), href: `#${PATHS.admin.shareholders}` },
          ...(name ? [{ label: name, href: `#${shareholderDetailsPath(shareholderId)}` }] : []),
          { label: title },
        ],
      }),
      [t, title, name, shareholderId],
    ),
  );

  useHeaderActions(
    useMemo(
      () =>
        actions ?? (
          <Button
            variant="secondary"
            onClick={() => navigate(shareholderDetailsPath(shareholderId))}
          >
            {t('shareholders.profile.backToProfile')}
          </Button>
        ),
      [actions, navigate, shareholderId, t],
    ),
  );
}
