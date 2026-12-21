import type { ReactNode } from 'react';

export type AuthArtName = 'change-email' | 'verify-email' | 'email-changed' | 'session-expired' | 'invite';

const LINE = 'fill-none stroke-on-sidebar-muted';
const GOLD = 'fill-none stroke-accent';

const envelope = (
  <g className={LINE}>
    <rect x="30" y="55" width="130" height="85" rx="10" />
    <path d="M32 60 95 105l63-45M32 137l45-44m81 44-45-44" />
  </g>
);

const badge = (children: ReactNode) => (
  <g>
    <circle cx="155" cy="130" r="24" className="fill-[#123A85] stroke-accent" />
    <g className={GOLD}>{children}</g>
  </g>
);

const lock = badge(
  <>
    <rect x="146" y="128" width="18" height="13" rx="3" />
    <path d="M149 128v-4a6 6 0 0 1 12 0v4" />
  </>,
);

const ART: Record<AuthArtName, ReactNode> = {
  'change-email': (
    <>
      <path d="M55 40q40-22 85-2" className={GOLD} strokeDasharray="5 6" />
      <path d="m130 34 11 5-9 7" className={GOLD} />
      {envelope}
      {lock}
    </>
  ),
  'verify-email': (
    <>
      {envelope}
      <rect x="58" y="30" width="74" height="36" rx="8" className="fill-[#0A1F51] stroke-accent" />
      {[72, 84, 96, 108, 120].map((x, i) => (
        <circle key={x} cx={x} cy="48" r="3" className={i < 3 ? 'fill-accent' : 'fill-on-sidebar-muted'} />
      ))}
      <path d="M155 104l24 9v17c0 15-10 24-24 29-14-5-24-14-24-29v-17z" className="fill-[#123A85] stroke-accent" />
      <path d="m145 131 7 7 13-13" className={GOLD} />
    </>
  ),
  'email-changed': (
    <>
      {envelope}
      {badge(<path d="m145 130 7 7 13-14" />)}
    </>
  ),
  invite: (
    <>
      <rect x="18" y="42" width="120" height="92" rx="10" className={LINE} />
      <rect x="30" y="58" width="34" height="38" rx="5" className={LINE} />
      <circle cx="47" cy="70" r="7" className={LINE} />
      <path d="M35 94c2-9 22-9 24 0" className={LINE} />
      <path d="M76 66h50M76 78h38M76 90h44" className={GOLD} />
      <rect x="28" y="108" width="40" height="8" rx="4" className={LINE} />
      <path d="M155 92l24 9v17c0 15-10 24-24 29-14-5-24-14-24-29v-17z" className="fill-[#123A85] stroke-accent" />
      <path d="m145 119 7 7 13-13" className={GOLD} />
    </>
  ),
  'session-expired': (
    <>
      <circle cx="95" cy="90" r="60" className={LINE} />
      <path d="M95 52v38l28 14" className={LINE} />
      <circle cx="95" cy="90" r="4" className="fill-accent" />
      {lock}
    </>
  ),
};

/** رسم زخرفي للوحة الهوية (01.12 – 01.15) */
export function AuthArt({ name }: { name: AuthArtName }) {
  return (
    <svg viewBox="0 0 200 180" className="w-52 max-w-full" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ART[name]}
    </svg>
  );
}
