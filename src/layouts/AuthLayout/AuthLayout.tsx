import type { ReactNode } from 'react';

function Logo({ brand, small = false, onLight = false }: { brand: string; small?: boolean; onLight?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-3 font-semibold ${small ? 'text-base/7' : 'text-xl/7'} ${onLight ? 'text-heading' : 'text-on-sidebar'}`}>
      <span
        className={`grid flex-none place-items-center rounded-sm bg-accent font-bold text-on-accent ${small ? 'size-7 text-sm/7' : 'size-8.5 text-lg/7'}`}
        aria-hidden="true"
      >
        {brand.trim().charAt(0)}
      </span>
      <span>{brand}</span>
    </div>
  );
}

interface AuthSplitLayoutProps {
  brand?: string;
  /** السطر الأول من العنوان، ثم السطر الملوّن */
  headline: string;
  highlight: string;
  description: string;
  footer: string;
  children: ReactNode;
}

/** نموذج على جهة، ولوحة هوية داكنة على الجهة الثانية (تختفي تحت 1024px) */
export function AuthSplitLayout({ brand = 'ريملينك', headline, highlight, description, footer, children }: AuthSplitLayoutProps) {
  return (
    <div className="grid min-h-full grid-cols-[minmax(0,1fr)] bg-bg lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      <main className="flex flex-col items-center justify-center gap-8 px-6 py-8">
        <div className="self-stretch lg:hidden"><Logo brand={brand} onLight /></div>
        <div className="flex w-full max-w-95 flex-col">{children}</div>
      </main>
      <aside className="hidden flex-col justify-between gap-8 bg-sidebar bg-[radial-gradient(circle,color-mix(in_srgb,var(--on-sidebar-muted)_18%,transparent)_1px,transparent_1.4px)] bg-[size:22px_22px] p-12 text-on-sidebar lg:flex">
        <Logo brand={brand} />
        <div className="flex flex-1 flex-col justify-center">
          <h2 className="m-0 text-[32px]/11.5 font-semibold text-on-sidebar">
            {headline}
            <br />
            <span className="text-accent">{highlight}</span>
          </h2>
          <p className="mt-4 mb-0 max-w-80 text-[15px]/6 text-on-sidebar-muted">{description}</p>
        </div>
        <div className="text-[13px]/5 text-on-sidebar-muted">{footer}</div>
      </aside>
    </div>
  );
}

/** بطاقة وسط الصفحة تحت شريط علوي بالهوية */
export function AuthCardLayout({ brand = 'ريملينك', children }: { brand?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col bg-bg">
      <header className="flex h-13 flex-none items-center bg-sidebar px-5"><Logo brand={brand} small /></header>
      <main className="flex flex-1 items-start justify-center px-6 py-13">
        <div className="box-border flex w-full max-w-100 flex-col rounded-md border border-border bg-surface p-8 shadow-card">{children}</div>
      </main>
    </div>
  );
}
