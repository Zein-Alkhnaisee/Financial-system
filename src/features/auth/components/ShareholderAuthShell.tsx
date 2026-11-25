import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthSplitLayout } from '@/layouts/AuthLayout';

function Chip({ label, dot, className }: { label: string; dot: string; className: string }) {
  return (
    <span
      className={`absolute inline-flex items-center gap-2 rounded-full border border-on-sidebar/20 bg-on-sidebar/10 px-4 py-2 text-sm/5 font-medium whitespace-nowrap text-on-sidebar backdrop-blur-sm ${className}`}
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * رسم الهوية في لوحة دخول المساهم: شعار في المنتصف تحيط به ثلاث حلقات وثلاث شارات زجاجية (زخرفي فقط).
 * أبعاده نسبية ضمن الحاوية حتى لا يخرج عن إطار اللوحة في شاشات 1024px فأعلى.
 */
function OrbitVisual({ initial }: { initial: string }) {
  const { t } = useTranslation();
  const ring = 'absolute rounded-full border';
  return (
    <div className="relative aspect-square w-full max-w-85" aria-hidden="true">
      <div className={`${ring} inset-0 border-on-sidebar/10`} />
      <div className={`${ring} inset-[15%] border-on-sidebar/15`} />
      <div className={`${ring} inset-[31%] border-on-sidebar/20`} />
      <div className="absolute top-1/2 left-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md bg-accent text-5xl/none font-bold text-on-accent shadow-overlay">
        {initial}
      </div>
      <Chip label={t('shareholderAuth.split.chips.profit')} dot="bg-success" className="top-[9%] left-[64%]" />
      <Chip label={t('shareholderAuth.split.chips.capital')} dot="bg-capital" className="top-[62%] left-[2%]" />
      <Chip label={t('shareholderAuth.split.chips.requests')} dot="bg-accent" className="top-[84%] left-[44%]" />
    </div>
  );
}

/** إطار شاشات دخول المساهم (الهاتف + OTP): لوحة هوية بنصف العرض كما في التصاميم */
export function ShareholderAuthShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const brand = t('common.appName');
  return (
    <AuthSplitLayout
      balanced
      brand={brand}
      tagline={t('shareholderAuth.brandTagline')}
      headline={t('shareholderAuth.split.headline')}
      highlight={t('shareholderAuth.split.highlight')}
      description={t('shareholderAuth.split.description')}
      visual={<OrbitVisual initial={brand.trim().charAt(0)} />}
    >
      {children}
    </AuthSplitLayout>
  );
}
