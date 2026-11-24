import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthCardLayout, AuthSplitLayout } from '@/layouts/AuthLayout';

/** نص لوحة الهوية في شاشات دخول الأدمن (كما في التصاميم) */
export function AdminAuthSplit({ children, variant = 'default' }: { children: ReactNode; variant?: 'default' | 'two-factor' }) {
  const { t } = useTranslation();
  if (variant === 'two-factor') {
    return (
      <AuthSplitLayout
        brand={t('common.appName')}
        headline={t('twoFactor.split.headline')}
        highlight={t('twoFactor.split.highlight')}
        description={t('twoFactor.split.description')}
        footer={t('twoFactor.split.footer')}
      >
        {children}
      </AuthSplitLayout>
    );
  }
  return (
    <AuthSplitLayout
      headline="أموال المساهمين بوضوح،"
      highlight="رقمًا رقمًا."
      description="رأس المال والأرباح والطلبات في مكان واحد، وكل عملية مسجّلة بمن نفّذها ومتى."
      footer="لوحة الإدارة · نسخة سطح المكتب"
    >
      {children}
    </AuthSplitLayout>
  );
}

export function AdminAuthCard({ children }: { children: ReactNode }) {
  return <AuthCardLayout>{children}</AuthCardLayout>;
}
