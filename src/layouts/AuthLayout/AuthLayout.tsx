import type { ReactNode } from 'react';
import { BRAND_PATTERN_STYLE } from '../brandPattern.ts';

function Logo({ brand, tagline, small = false, onLight = false }: { brand: string; tagline?: string; small?: boolean; onLight?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-3 font-semibold ${small ? 'text-base/7' : 'text-xl/7'} ${onLight ? 'text-heading' : 'text-on-sidebar'}`}>
      <span
        className={`grid flex-none place-items-center rounded-sm bg-accent font-bold text-on-accent ${small ? 'size-7 text-sm/7' : 'size-8.5 text-lg/7'}`}
        aria-hidden="true"
      >
        {brand.trim().charAt(0)}
      </span>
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
  /** لوحة الهوية بنصف العرض (دخول المساهم) بدل نسبة 5:3 */
  balanced?: boolean;
  children: ReactNode;
}

/** نموذج على جهة، ولوحة هوية داكنة على الجهة الثانية (تختفي تحت 1024px) */
export function AuthSplitLayout({ brand = 'ريملينك', tagline, headline, highlight, description, visual, footer, balanced = false, children }: AuthSplitLayoutProps) {
  const heading = (
    <div className="rl-stagger relative flex flex-col">
      <h2 className="m-0 text-[32px]/11.5 font-semibold text-on-sidebar">
        {headline}
        <br />
        <span className="text-accent">{highlight}</span>
      </h2>
      <p className="mt-4 mb-0 max-w-80 text-[15px]/6 text-on-sidebar-muted">{description}</p>
    </div>
  );
  return (
    <div className={`grid min-h-full grid-cols-[minmax(0,1fr)] bg-bg ${balanced ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]'}`}>
      <main className="flex flex-col items-center justify-center gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-8">
        <div className="self-stretch lg:hidden"><Logo brand={brand} tagline={tagline} onLight /></div>
        <div className="flex w-full max-w-95 flex-col animate-page-in">{children}</div>
      </main>
      <aside
        style={balanced ? BRAND_PATTERN_STYLE : undefined}
        className={`relative hidden flex-col justify-between gap-8 overflow-hidden bg-sidebar p-12 text-on-sidebar lg:flex ${balanced ? '' : 'bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-sidebar-muted)_18%,transparent)_1px,transparent_1.4px)] bg-[size:22px_22px]'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-20 size-72 rounded-full bg-accent/14 blur-3xl animate-ambient-drift"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-20 size-80 rounded-full bg-primary/40 blur-3xl animate-ambient-drift"
          style={{ animationDelay: '-6s' }}
        />
        <div className="relative"><Logo brand={brand} tagline={tagline} /></div>
        {visual ? (
          <>
            <div className="relative flex flex-1 items-center justify-center">{visual}</div>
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
    <div className="flex min-h-full flex-col bg-bg">
      <header className="flex h-13 flex-none items-center bg-sidebar px-4 sm:px-5"><Logo brand={brand} small /></header>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:px-6 sm:py-13">
        <div className="box-border flex w-full max-w-100 flex-col rounded-md border border-border bg-surface p-5 shadow-card animate-page-in sm:p-8">{children}</div>
      </main>
    </div>
  );
}
