import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTilt3D } from '@/hooks/useTilt3D';
import { AuthSplitLayout } from '@/layouts/AuthLayout';

function Chip({
  label,
  dot,
  className,
  style,
}: {
  label: string;
  dot: string;
  className: string;
  style?: CSSProperties;
}) {
  return (
    <span
      style={style}
      className={`absolute inline-flex items-center gap-2 rounded-full border border-on-sidebar/25 bg-on-sidebar/12 px-4 py-2 text-sm/5 font-medium whitespace-nowrap text-on-sidebar shadow-[0_10px_24px_-8px_rgba(12,11,20,0.55)] backdrop-blur-md ${className}`}
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * رسم الهوية في لوحة دخول المساهم: مشهد ثلاثي الأبعاد بحلقات دوّارة بطيئة وشعار بارز وشارات زجاجية طافية (زخرفي فقط).
 * أبعاده نسبية ضمن الحاوية حتى لا يخرج عن إطار اللوحة في شاشات 1024px فأعلى.
 */
function OrbitVisual({ initial }: { initial: string }) {
  const { t } = useTranslation();
  const tiltProps = useTilt3D<HTMLDivElement>({ maxTilt: 8, glareOpacity: 0 });
  const ring = 'absolute rounded-full border';
  return (
    <div
      {...tiltProps}
      className="rl-scene-3d relative aspect-square w-full max-w-85"
      aria-hidden="true"
    >
      <div
        className={`${ring} inset-0 border-dashed border-on-sidebar/12 animate-orbit-spin`}
        style={{ transform: 'translateZ(6px)' }}
      />
      <div
        className={`${ring} inset-[15%] border-on-sidebar/18 animate-orbit-spin-reverse`}
        style={{ transform: 'translateZ(16px)' }}
      />
      <div
        className={`${ring} inset-[31%] border-on-sidebar/24`}
        style={{ transform: 'translateZ(24px)' }}
      />
      <div
        className="absolute top-1/2 left-1/2 grid size-24 place-items-center rounded-md bg-accent text-5xl/none font-bold text-on-accent shadow-[0_18px_38px_-10px_rgba(243,179,41,0.55)]"
        style={{ transform: 'translate(-50%, -50%) translateZ(42px)' }}
      >
        {initial}
      </div>
      <Chip
        label={t('shareholderAuth.split.chips.profit')}
        dot="bg-success"
        className="top-[9%] left-[64%] animate-float-slow"
        style={{ '--z': '34px' } as CSSProperties}
      />
      <Chip
        label={t('shareholderAuth.split.chips.capital')}
        dot="bg-capital"
        className="top-[62%] left-[2%] animate-float-slow-alt"
        style={{ '--z': '26px', animationDelay: '0.8s' } as CSSProperties}
      />
      <Chip
        label={t('shareholderAuth.split.chips.requests')}
        dot="bg-accent"
        className="top-[84%] left-[44%] animate-float-slow"
        style={{ '--z': '38px', animationDelay: '1.6s' } as CSSProperties}
      />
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
