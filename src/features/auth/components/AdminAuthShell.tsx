import type { CSSProperties, ReactNode } from 'react';
import { CheckCircle2, Coins, Landmark, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTilt3D } from '@/hooks/useTilt3D';
import { AuthCardLayout, AuthSplitLayout } from '@/layouts/AuthLayout';

const BARS = [36, 52, 44, 68, 60, 88];

/** معاينة ثلاثية الأبعاد للوحة القيادة المالية في شاشة دخول الأدمن (زخرفي فقط) */
function AdminControlVisual() {
  const tiltProps = useTilt3D<HTMLDivElement>({ maxTilt: 6, glareOpacity: 0 });

  return (
    <div
      {...tiltProps}
      className="rl-scene-3d relative mx-auto w-full max-w-[340px] py-6 select-none"
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute inset-x-6 top-8 bottom-8 rounded-full bg-gradient-to-tr from-primary/40 via-accent/20 to-success/15 blur-2xl"
        style={{ transform: 'translateZ(2px)' }}
      />

      {/* اللوحة الرئيسية */}
      <div
        className="relative flex flex-col gap-4 overflow-hidden rounded-[20px] border border-on-sidebar/18 bg-gradient-to-br from-white/12 via-white/6 to-white/[0.02] p-5 shadow-[0_28px_60px_-18px_rgba(8,4,16,0.75),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl"
        style={{ transform: 'translateZ(22px)' }}
      >
        {/* شارات العملات الثلاث */}
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-0.5 rounded-[12px] border border-on-sidebar/12 bg-on-sidebar/8 px-2.5 py-2">
            <span className="text-[10px] font-medium text-on-sidebar-muted">USD</span>
            <bdi dir="ltr" className="text-xs font-semibold text-[#6EE7B7] tabular-nums">$840K</bdi>
          </div>
          <div className="flex flex-col gap-0.5 rounded-[12px] border border-on-sidebar/12 bg-on-sidebar/8 px-2.5 py-2">
            <span className="text-[10px] font-medium text-on-sidebar-muted">EUR</span>
            <bdi dir="ltr" className="text-xs font-semibold text-on-sidebar tabular-nums">€215K</bdi>
          </div>
          <div className="flex flex-col gap-0.5 rounded-[12px] border border-accent/30 bg-accent/14 px-2.5 py-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-accent">
              <Coins size={10} /> GOLD
            </span>
            <bdi dir="ltr" className="text-xs font-semibold text-accent tabular-nums">1,420g</bdi>
          </div>
        </div>

        {/* أعمدة الأداء المصغّرة */}
        <div className="flex h-16 items-end justify-between gap-2 rounded-[12px] border border-on-sidebar/10 bg-black/15 px-3.5 pt-3 pb-2">
          {BARS.map((pct, i) => (
            <span
              key={i}
              className={`w-full origin-bottom rounded-t-[5px] animate-bar-grow ${
                i === BARS.length - 1
                  ? 'bg-gradient-to-t from-accent/70 to-[#FDD974] shadow-[0_0_12px_rgba(247,188,70,0.45)]'
                  : 'bg-gradient-to-t from-on-sidebar/15 to-on-sidebar/40'
              }`}
              style={{ height: `${pct}%`, animationDelay: `${i * 70}ms` }}
            />
          ))}
        </div>

        {/* سطرا تدقيق حيّان */}
        <div className="flex flex-col gap-2 text-[11px]">
          <div className="flex items-center justify-between gap-2 rounded-[10px] bg-on-sidebar/6 px-3 py-2">
            <span className="inline-flex items-center gap-2 text-on-sidebar">
              <CheckCircle2 size={13} className="text-[#4ADE80]" />
              توزيع أرباح شهري
            </span>
            <span className="text-on-sidebar-muted">معتمد</span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-[10px] bg-on-sidebar/6 px-3 py-2">
            <span className="inline-flex items-center gap-2 text-on-sidebar">
              <Landmark size={13} className="text-accent" />
              إيداع رأس مال جديد
            </span>
            <span className="text-on-sidebar-muted">مسجّل</span>
          </div>
        </div>
      </div>

      {/* شارة أمان طافية بعمق 3D */}
      <div
        className="absolute -bottom-1 -start-2 flex items-center gap-2 rounded-full border border-on-sidebar/20 bg-[#0F2F66]/95 px-3.5 py-2 text-xs font-medium text-on-sidebar shadow-[0_14px_30px_-8px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-float-slow"
        style={{ '--z': '44px' } as CSSProperties}
      >
        <ShieldCheck size={14} className="text-accent" />
        <span>2FA · سجل تدقيق كامل</span>
      </div>
    </div>
  );
}

/** نص لوحة الهوية في شاشات دخول الأدمن مع معاينة 3D عصرية */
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
        visual={<AdminControlVisual />}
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
      visual={<AdminControlVisual />}
    >
      {children}
    </AuthSplitLayout>
  );
}

export function AdminAuthCard({ children }: { children: ReactNode }) {
  return <AuthCardLayout>{children}</AuthCardLayout>;
}
