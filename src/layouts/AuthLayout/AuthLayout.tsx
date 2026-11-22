import type { ReactNode } from 'react';
import './auth-layout.css';

function Logo({ brand, small = false }: { brand: string; small?: boolean }) {
  return (
    <div className={small ? 'auth-logo auth-logo-sm' : 'auth-logo'}>
      <span className="auth-logo-mark" aria-hidden="true">{brand.trim().charAt(0)}</span>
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
    <div className="auth-split">
      <main className="auth-main">
        <div className="auth-mobile-brand"><Logo brand={brand} /></div>
        <div className="auth-panel">{children}</div>
      </main>
      <aside className="auth-brand">
        <Logo brand={brand} />
        <div className="auth-brand-body">
          <h2 className="auth-brand-title">
            {headline}
            <br />
            <span className="auth-brand-accent">{highlight}</span>
          </h2>
          <p className="auth-brand-text">{description}</p>
        </div>
        <div className="auth-brand-footer">{footer}</div>
      </aside>
    </div>
  );
}

/** بطاقة وسط الصفحة تحت شريط علوي بالهوية */
export function AuthCardLayout({ brand = 'ريملينك', children }: { brand?: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <header className="auth-topbar"><Logo brand={brand} small /></header>
      <main className="auth-card-wrap">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
