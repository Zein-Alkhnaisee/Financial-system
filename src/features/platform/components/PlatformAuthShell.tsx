import type { ReactNode } from 'react';
import { Alert, cx } from '@/ui';
import { PlatformBrandPanel } from './PlatformBrandPanel.tsx';
import { PlatformBrand } from './PlatformBrand.tsx';

/** حقول المنصة (00): ارتفاع 50 */
export const platformInput = (invalid = false) =>
  cx('h-12.5! px-3.5! text-sm!', invalid && 'border-danger!');

export const PLATFORM_LINK = 'self-start cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-primary-text no-underline hover:underline';

/** إطار شاشات مصادقة المنصة: النموذج على اليمين ولوحة الهوية على اليسار (تختفي تحت 1024px) */
export function PlatformAuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="rl-platform grid min-h-full bg-surface lg:grid-cols-[minmax(0,746fr)_minmax(0,534fr)]">
      <main className="flex flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="mb-8 self-stretch rounded-2xl bg-[#0a1f51] px-4 lg:hidden"><PlatformBrand /></div>
        <div className="flex w-full max-w-115 flex-col gap-4.5 animate-page-in">
          <h1 className="m-0 text-center text-[30px] font-bold leading-[1.45] text-heading">{title}</h1>
          <p className="m-0 text-center text-sm text-text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
      <PlatformBrandPanel />
    </div>
  );
}

export function PlatformAlert({ tone = 'danger', title = 'تنبيه', children }: { tone?: 'danger' | 'warning' | 'success' | 'info'; title?: string; children: ReactNode }) {
  return (
    <div className="[&>div]:p-4 [&_strong]:text-[15px] [&_strong]:font-bold [&_strong]:leading-6 [&_div]:text-[13px]/5">
      <Alert tone={tone} title={title}>{children}</Alert>
    </div>
  );
}
