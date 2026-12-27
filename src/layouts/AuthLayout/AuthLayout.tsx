import type { ReactNode } from 'react';
import { BrandMark } from '@/ui';
import { LogoDrawing } from './LogoDrawing.tsx';

function Logo({ brand, tagline, small = false, onLight = false }: { brand: string; tagline?: string; small?: boolean; onLight?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-3 font-semibold ${small ? 'text-base/7' : 'text-xl/7'} ${onLight ? 'text-heading' : 'text-on-sidebar'}`}>
      <BrandMark size={small ? 'sm' : 'md'} onLight={onLight} />
      {tagline ? (
        <span className="flex flex-col">
          <span>{brand}</span>
          <span className={`text-xs/4.5 font-medium ${onLight ? 'text-primary-text' : 'text-on-sidebar-muted'}`}>{tagline}</span>
        </span>
      ) : (
        <span>{brand}</span>
      )}
    </div>
  );
}

interface AuthSplitLayoutProps {
  brand?: string;
  /** سطر صغير تحت الشعار، مثل «بوابة المساهم» */
  tagline?: string;
  /** السطر الأول من العنوان، ثم السطر الملوّن */
  headline: string;
  highlight: string;
  description: string;
  /** إن مُرّر: يملأ وسط اللوحة، وينزل العنوان والوصف لأسفلها (بدل التذييل) */
  visual?: ReactNode;
  footer?: string;
  /** نص الشارة أعلى اللوحة */
  badge?: string;
  /** لوحة الهوية بنصف العرض (دخول المساهم) بدل نسبة 5:3 */
  balanced?: boolean;
  children: ReactNode;
}

/** نموذج على جهة، ولوحة هوية داكنة على الجهة الثانية (تختفي تحت 1024px) */
export function AuthSplitLayout({ brand = 'ريملينك', tagline, headline, highlight, description, visual, footer, badge = 'نظام مالي موثّق', balanced = false, children }: AuthSplitLayoutProps) {
  const heading = (
    <div className="rl-stagger relative flex flex-col">
      <h2 className={`m-0 font-semibold text-on-sidebar ${balanced ? 'text-[32px]/11.5' : 'text-[30px]/10.5'}`}>
        {headline}
        <br />
        <span className="text-accent">{highlight}</span>
      </h2>
      <p className={`mb-0 text-[15px]/6 text-on-sidebar-muted ${balanced ? 'mt-4 max-w-80' : 'mt-2.5'}`}>{description}</p>
    </div>
  );
  return (
    <div className={`grid min-h-full grid-cols-[minmax(0,1fr)] ${balanced ? 'bg-[#F4F7FF] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]' : 'bg-surface lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'}`}>
      <main className="flex flex-col items-center justify-center gap-6 px-4 py-8 sm:gap-8 sm:px-8 sm:py-10 lg:px-12 lg:[@media(max-height:760px)]:py-4">
        <div className="self-stretch lg:hidden"><Logo brand={brand} tagline={tagline} onLight /></div>
        <div className="flex w-full max-w-[440px] flex-col animate-page-in">{children}</div>
      </main>
      <aside
        style={{
          // لوحة الأدمن تدرّج صافٍ يُرسم فوقه شعار الشركة؛ بوابة المساهم تحتفظ بالتوهج والشبكة
          backgroundImage: !balanced
            ? 'linear-gradient(155deg, #1750A9 0%, #123A85 50%, #0A1F51 100%)'
            : 'radial-gradient(circle at 18% 14%, rgba(247,188,70, 0.16) 0%, transparent 42%), radial-gradient(circle at 86% 82%, rgba(21,83,179, 0.34) 0%, transparent 48%), linear-gradient(155deg, #0F2F66 0%, #1344AB 48%, #0B2147 100%)',
        }}
        className="relative hidden flex-col justify-between gap-8 overflow-hidden bg-sidebar p-10 text-on-sidebar lg:flex xl:p-12"
      >
        {/* خلفية خافتة بعرض اللوحة، حوافها كاملة، تبدأ تحت الترويسة وتخفت خلف النص */}
        {!balanced && <LogoDrawing className="absolute top-[max(3rem,6.5%)] right-0 opacity-48 w-[max(104%,52vh)] max-w-none mask-[linear-gradient(black_62%,rgb(0_0_0/0.45)_88%)]" />}
        {balanced && (
          <>
        {/* شبكة معمارية دقيقة متلاشية بدل النقاط التقليدية */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(115,170,245, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(115,170,245, 0.16) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 25%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 45%, black 25%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-20 size-80 rounded-full bg-accent/15 blur-3xl animate-ambient-drift"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-20 size-96 rounded-full bg-primary/40 blur-3xl animate-ambient-drift"
          style={{ animationDelay: '-6s' }}
        />
          </>
        )}
        <div className="relative flex items-center justify-between gap-4">
          <Logo brand={brand} tagline={tagline} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-on-sidebar/25 bg-on-sidebar/12 px-3 py-1 text-xs font-medium text-on-sidebar/95 backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-[#4ADE80] animate-status-pulse" aria-hidden="true" />
            {badge}
          </span>
        </div>
        {visual ? (
          <>
            <div className="relative flex flex-1 items-center justify-center py-4">{visual}</div>
            {heading}
          </>
        ) : (
          <>
            <div className="relative flex flex-1 flex-col justify-center">{heading}</div>
            {footer && <div className="relative text-[13px]/5 text-on-sidebar-muted">{footer}</div>}
          </>
        )}
      </aside>
    </div>
  );
}

/** بطاقة وسط الصفحة تحت شريط علوي بالهوية */
export function AuthCardLayout({ brand = 'ريملينك', children }: { brand?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-[#F4F7FF]">
      <header className="flex h-13 flex-none items-center bg-sidebar px-4 sm:px-5"><Logo brand={brand} small /></header>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:px-6 sm:py-13">
        <div className="box-border flex w-full max-w-100 flex-col rounded-md border border-border bg-surface p-5 shadow-card animate-page-in sm:p-8">{children}</div>
      </main>
    </div>
  );
}
