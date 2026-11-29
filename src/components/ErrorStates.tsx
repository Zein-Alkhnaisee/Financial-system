import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

interface StatusScreenProps {
  /** رمز كبير يظهر أعلى الرسالة (403، 404…) */
  code?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}

/** بطاقة حالة كاملة في وسط مساحة المحتوى (خطأ صلاحية، صفحة غير موجودة…) */
export function StatusScreen({ code, title, description, action }: StatusScreenProps) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-md border border-border bg-surface shadow-card animate-page-in">
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center" role="status">
        {code ? (
          <span className="text-[56px]/none font-bold tabular-nums text-primary-text" aria-hidden="true">
            {code}
          </span>
        ) : null}
        <h2 className="m-0 mt-2 text-xl/7 font-semibold text-heading">{title}</h2>
        {description ? <p className="m-0 mb-4 max-w-95 text-sm/5.5 text-text-muted">{description}</p> : null}
        {action}
      </div>
    </div>
  );
}

interface BackAction {
  /** المسار عند الضغط (الافتراضي: الصفحة الرئيسية لدور المستخدم) */
  backTo?: string;
  backLabel?: string;
}

/** الصفحة الرئيسية لدور المستخدم الحالي */
function useHomePath(): string {
  const role = useAuthStore((s) => s.role);
  return role ? PATHS[role].home : PATHS.admin.login;
}

/** 403: لا يملك المستخدم صلاحية هذه الصفحة */
export function ForbiddenState({
  title,
  description,
  backTo,
  backLabel,
}: BackAction & { title?: ReactNode; description?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const home = useHomePath();
  return (
    <StatusScreen
      code="403"
      title={title ?? t('errors.forbidden.title')}
      description={description ?? t('errors.forbidden.body')}
      action={
        <Button variant="secondary" onClick={() => navigate(backTo ?? home)}>
          {backLabel ?? t('common.backToHome')}
        </Button>
      }
    />
  );
}

/** 404: العنصر أو الصفحة غير موجودة */
export function NotFoundState({
  title,
  description,
  backTo,
  backLabel,
}: BackAction & { title?: ReactNode; description?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const home = useHomePath();
  return (
    <StatusScreen
      code="404"
      title={title ?? t('errors.notFound.title')}
      description={description ?? t('errors.notFound.body')}
      action={
        <Button variant="secondary" onClick={() => navigate(backTo ?? home)}>
          {backLabel ?? t('common.backToHome')}
        </Button>
      }
    />
  );
}

/** مسار غير معروف داخل إطار لوحة التحكم (path: '*') */
export function NotFoundPage() {
  return <NotFoundState />;
}
