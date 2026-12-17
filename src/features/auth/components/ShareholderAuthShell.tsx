import type { CSSProperties, ReactNode } from 'react';
import { ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTilt3D } from '@/hooks/useTilt3D';
import { AuthSplitLayout } from '@/layouts/AuthLayout';
import { BrandMark } from '@/ui';

/**
 * مشهد 3D تفاعلي لمعاينة محفظة المساهم (بطاقة ثروة زجاجية + مخطط نمو + شارات عائمة) — زخرفي فقط.
 */
function WealthShowcaseVisual() {
  const { t } = useTranslation();
  const tiltProps = useTilt3D<HTMLDivElement>({ maxTilt: 7, glareOpacity: 0 });

  return (
    <div
      {...tiltProps}
      className="rl-scene-3d relative mx-auto w-full max-w-[380px] py-8 select-none"
      aria-hidden="true"
    >
      {/* هالة خلفية دافئة خلف البطاقة */}
      <div
        className="pointer-events-none absolute inset-x-8 top-10 bottom-10 rounded-full bg-gradient-to-tr from-accent/25 via-primary/35 to-success/20 blur-2xl"
        style={{ transform: 'translateZ(2px)' }}
      />

      {/* البطاقة الرئيسية ثلاثية الأبعاد (محفظة المساهم) */}
      <div
        className="relative overflow-hidden rounded-[20px] border border-on-sidebar/20 bg-gradient-to-br from-white/14 via-white/7 to-white/[0.03] p-5 shadow-[0_28px_60px_-18px_rgba(8,4,16,0.75),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl"
        style={{ transform: 'translateZ(24px)' }}
      >
        {/* رأس البطاقة: شريحة معدنية + شارة العملة */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" className="size-8" />
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-on-sidebar">{t('shareholderAuth.brandTagline')}</span>
              <span className="text-[11px] text-on-sidebar-muted">USD · EUR · GOLD</span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#6EE7B7]">
            <TrendingUp size={12} strokeWidth={2} />
            <bdi dir="ltr">+14.8%</bdi>
          </span>
        </div>

        {/* رصيد تمثيلي ومخطط نمو انسيابي */}
        <div className="mt-5 flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-on-sidebar-muted">{t('shareholderAuth.split.chips.capital')} + {t('shareholderAuth.split.chips.profit')}</span>
            <bdi dir="ltr" className="text-[26px]/8 font-semibold tracking-tight text-on-sidebar tabular-nums">
              142,850<span className="text-base font-medium text-on-sidebar-muted">.00</span>
            </bdi>
          </div>
          <svg viewBox="0 0 110 42" className="h-10 w-26 overflow-visible">
            <defs>
              <linearGradient id="rl-auth-spark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#4ADE80" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M2 36 C 18 33, 24 24, 38 25 C 52 26, 60 14, 74 16 C 88 18, 96 7, 108 4 L 108 42 L 2 42 Z"
              fill="url(#rl-auth-spark)"
            />
            <path
              d="M2 36 C 18 33, 24 24, 38 25 C 52 26, 60 14, 74 16 C 88 18, 96 7, 108 4"
              fill="none"
              stroke="#4ADE80"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="108" cy="4" r="3.5" fill="#4ADE80" />
          </svg>
        </div>

        {/* شريط فصل رأس المال عن الربح */}
        <div className="mt-5 flex flex-col gap-2">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-on-sidebar/10 p-0.5">
            <div className="h-full w-[76%] rounded-full bg-gradient-to-l from-accent to-[#D9A238]" />
            <div className="ms-1 h-full w-[24%] rounded-full bg-gradient-to-l from-[#4ADE80] to-[#16A34A]" />
          </div>
          <div className="flex items-center justify-between text-[11px] text-on-sidebar-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" />
              {t('shareholderAuth.split.chips.capital')} 76%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#4ADE80]" />
              {t('shareholderAuth.split.chips.profit')} 24%
            </span>
          </div>
        </div>
      </div>

      {/* بطاقة علوية عائمة بعمق 3D أعلى */}
      <div
        className="absolute -top-1 -end-3 flex items-center gap-2.5 rounded-[14px] border border-on-sidebar/20 bg-[#0F2F66]/90 px-3.5 py-2.5 shadow-[0_18px_34px_-10px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-float-slow"
        style={{ '--z': '48px' } as CSSProperties}
      >
        <span className="grid size-8 place-items-center rounded-[10px] bg-success/20 text-[#4ADE80]">
          <Sparkles size={15} strokeWidth={1.8} />
        </span>
        <div className="flex flex-col leading-tight">
          <span className="text-[11px] text-on-sidebar-muted">{t('shareholderAuth.split.chips.profit')}</span>
          <bdi dir="ltr" className="text-xs font-semibold text-[#6EE7B7] tabular-nums">+$1,240.00</bdi>
        </div>
      </div>

      {/* بطاقة سفلية عائمة بعمق 3D */}
      <div
        className="absolute -bottom-1 -start-3 flex items-center gap-2.5 rounded-[14px] border border-on-sidebar/20 bg-[#0F2F66]/90 px-3.5 py-2.5 shadow-[0_18px_34px_-10px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-float-slow-alt"
        style={{ '--z': '42px', animationDelay: '0.9s' } as CSSProperties}
      >
        <span className="grid size-8 place-items-center rounded-[10px] bg-accent/20 text-accent">
          <ShieldCheck size={15} strokeWidth={1.8} />
        </span>
        <div className="flex flex-col leading-tight">
          <span className="text-xs font-semibold text-on-sidebar">{t('shareholderAuth.split.chips.requests')}</span>
          <span className="text-[11px] text-on-sidebar-muted">OTP · حماية لحظية</span>
        </div>
      </div>
    </div>
  );
}

/** إطار شاشات دخول المساهم (الهاتف + OTP): لوحة هوية بنصف العرض بتصميم 3D عصري */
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
      visual={<WealthShowcaseVisual />}
    >
      {children}
    </AuthSplitLayout>
  );
}
