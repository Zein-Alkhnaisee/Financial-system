import type { ReactNode } from 'react';
import { cx } from '../../lib/cx.ts';

/**
 * أعلام مرسومة SVG داخليًا (مبسّطة) لأن أعلام الإيموجي لا تظهر على ويندوز/إلكترون.
 * كل علم على مساحة 30×20.
 */

function starPoints(cx0: number, cy0: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx0 + radius * Math.cos(angle)).toFixed(2)},${(cy0 + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

/** شريط مسنّن عند السارية (قطر، البحرين) */
function serrated(teeth: number, base: number, tip: number): string {
  const pts = [`0,0`, `${base},0`];
  const step = 20 / teeth;
  for (let i = 0; i < teeth; i += 1) {
    pts.push(`${tip},${(i * step + step / 2).toFixed(2)}`, `${base},${((i + 1) * step).toFixed(2)}`);
  }
  pts.push('0,20');
  return pts.join(' ');
}

const tri = (top: string, mid: string, bottom: string) => (
  <>
    <rect width="30" height="6.67" fill={top} />
    <rect y="6.67" width="30" height="6.66" fill={mid} />
    <rect y="13.33" width="30" height="6.67" fill={bottom} />
  </>
);

const vtri = (left: string, mid: string, right: string) => (
  <>
    <rect width="10" height="20" fill={left} />
    <rect x="10" width="10" height="20" fill={mid} />
    <rect x="20" width="10" height="20" fill={right} />
  </>
);

const FLAGS: Record<string, ReactNode> = {
  SY: (
    <>
      {tri('#007A3D', '#FFFFFF', '#000000')}
      {[9, 15, 21].map((x) => (
        <polygon key={x} points={starPoints(x, 10, 2.3)} fill="#CE1126" />
      ))}
    </>
  ),
  LB: (
    <>
      <rect width="30" height="20" fill="#ED1C24" />
      <rect y="5" width="30" height="10" fill="#FFFFFF" />
      <polygon points="15,5.8 19.5,13.4 16,13.4 16,14.4 14,14.4 14,13.4 10.5,13.4" fill="#00A651" />
    </>
  ),
  JO: (
    <>
      {tri('#000000', '#FFFFFF', '#007A3D')}
      <polygon points="0,0 14,10 0,20" fill="#CE1126" />
      <polygon points={starPoints(5, 10, 1.8)} fill="#FFFFFF" />
    </>
  ),
  PS: (
    <>
      {tri('#000000', '#FFFFFF', '#007A3D')}
      <polygon points="0,0 12,10 0,20" fill="#CE1126" />
    </>
  ),
  IQ: (
    <>
      {tri('#CE1126', '#FFFFFF', '#000000')}
      <rect x="9" y="9" width="12" height="2" rx="0.8" fill="#007A3D" />
    </>
  ),
  SA: (
    <>
      <rect width="30" height="20" fill="#006C35" />
      <rect x="8" y="6" width="14" height="1.6" rx="0.8" fill="#FFFFFF" />
      <rect x="9.5" y="9" width="11" height="1.2" rx="0.6" fill="#FFFFFF" />
      <rect x="8" y="13" width="13" height="0.9" rx="0.45" fill="#FFFFFF" />
      <rect x="21" y="12.4" width="1" height="2.1" fill="#FFFFFF" />
    </>
  ),
  AE: (
    <>
      {tri('#009739', '#FFFFFF', '#000000')}
      <rect width="8" height="20" fill="#EF3340" />
    </>
  ),
  QA: (
    <>
      <rect width="30" height="20" fill="#8A1538" />
      <polygon points={serrated(9, 8, 11)} fill="#FFFFFF" />
    </>
  ),
  KW: (
    <>
      {tri('#007A3D', '#FFFFFF', '#CE1126')}
      <polygon points="0,0 7,6.67 7,13.33 0,20" fill="#000000" />
    </>
  ),
  BH: (
    <>
      <rect width="30" height="20" fill="#CE1126" />
      <polygon points={serrated(5, 8, 12)} fill="#FFFFFF" />
    </>
  ),
  OM: (
    <>
      {tri('#FFFFFF', '#DB161B', '#008000')}
      <rect width="9" height="20" fill="#DB161B" />
    </>
  ),
  YE: tri('#CE1126', '#FFFFFF', '#000000'),
  EG: (
    <>
      {tri('#CE1126', '#FFFFFF', '#000000')}
      <circle cx="15" cy="10" r="2" fill="#C09300" />
    </>
  ),
  LY: (
    <>
      <rect width="30" height="5" fill="#E70013" />
      <rect y="5" width="30" height="10" fill="#000000" />
      <rect y="15" width="30" height="5" fill="#239E46" />
      <circle cx="14.5" cy="10" r="2.6" fill="#FFFFFF" />
      <circle cx="15.4" cy="10" r="2.1" fill="#000000" />
      <polygon points={starPoints(17.8, 10, 1.2)} fill="#FFFFFF" />
    </>
  ),
  TN: (
    <>
      <rect width="30" height="20" fill="#E70013" />
      <circle cx="15" cy="10" r="5.2" fill="#FFFFFF" />
      <circle cx="15.5" cy="10" r="3.4" fill="#E70013" />
      <circle cx="16.4" cy="10" r="2.7" fill="#FFFFFF" />
      <polygon points={starPoints(16.8, 10, 1.5)} fill="#E70013" />
    </>
  ),
  DZ: (
    <>
      <rect width="15" height="20" fill="#006633" />
      <rect x="15" width="15" height="20" fill="#FFFFFF" />
      <circle cx="15" cy="10" r="4.4" fill="#D21034" />
      <circle cx="16.2" cy="10" r="3.5" fill="#FFFFFF" />
      <polygon points={starPoints(17.2, 10, 1.6)} fill="#D21034" />
    </>
  ),
  MA: (
    <>
      <rect width="30" height="20" fill="#C1272D" />
      <polygon points={starPoints(15, 10, 4.2)} fill="none" stroke="#006233" strokeWidth="1.2" />
    </>
  ),
  SD: (
    <>
      {tri('#D21034', '#FFFFFF', '#000000')}
      <polygon points="0,0 12,10 0,20" fill="#007229" />
    </>
  ),
  TR: (
    <>
      <rect width="30" height="20" fill="#E30A17" />
      <circle cx="11" cy="10" r="5" fill="#FFFFFF" />
      <circle cx="12.3" cy="10" r="4" fill="#E30A17" />
      <polygon points={starPoints(17, 10, 2.2)} fill="#FFFFFF" />
    </>
  ),
  DE: tri('#000000', '#DD0000', '#FFCE00'),
  NL: tri('#AE1C28', '#FFFFFF', '#21468B'),
  SE: (
    <>
      <rect width="30" height="20" fill="#006AA7" />
      <rect x="9" width="3.5" height="20" fill="#FECC00" />
      <rect y="8.25" width="30" height="3.5" fill="#FECC00" />
    </>
  ),
  FR: vtri('#002395', '#FFFFFF', '#ED2939'),
  IT: vtri('#009246', '#FFFFFF', '#CE2B37'),
  BE: vtri('#000000', '#FAE042', '#ED2939'),
  RO: vtri('#002B7F', '#FCD116', '#CE1126'),
  AT: tri('#ED2939', '#FFFFFF', '#ED2939'),
  ES: (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  CH: (
    <>
      <rect width="30" height="20" fill="#D52B1E" />
      <rect x="13" y="4.5" width="4" height="11" fill="#FFFFFF" />
      <rect x="9.5" y="8" width="11" height="4" fill="#FFFFFF" />
    </>
  ),
  NO: (
    <>
      <rect width="30" height="20" fill="#BA0C2F" />
      <rect x="8.5" width="5" height="20" fill="#FFFFFF" />
      <rect y="7.5" width="30" height="5" fill="#FFFFFF" />
      <rect x="9.7" width="2.6" height="20" fill="#00205B" />
      <rect y="8.7" width="30" height="2.6" fill="#00205B" />
    </>
  ),
  DK: (
    <>
      <rect width="30" height="20" fill="#C60C30" />
      <rect x="9" width="3.4" height="20" fill="#FFFFFF" />
      <rect y="8.3" width="30" height="3.4" fill="#FFFFFF" />
    </>
  ),
  GR: (
    <>
      <rect width="30" height="20" fill="#0D5EAF" />
      {[2.2, 6.7, 11.1, 15.6].map((y) => (
        <rect key={y} y={y} width="30" height="2.2" fill="#FFFFFF" />
      ))}
      <rect width="11" height="11" fill="#0D5EAF" />
      <rect x="4.5" width="2" height="11" fill="#FFFFFF" />
      <rect y="4.5" width="11" height="2" fill="#FFFFFF" />
    </>
  ),
  CY: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <ellipse cx="15" cy="9.5" rx="6" ry="3.6" fill="#D57800" />
      <path d="M10 15.2 Q15 17.5 20 15.2" fill="none" stroke="#4E5B31" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  PL: (
    <>
      <rect width="30" height="10" fill="#FFFFFF" />
      <rect y="10" width="30" height="10" fill="#DC143C" />
    </>
  ),
  CA: (
    <>
      <rect width="7.5" height="20" fill="#FF0000" />
      <rect x="7.5" width="15" height="20" fill="#FFFFFF" />
      <rect x="22.5" width="7.5" height="20" fill="#FF0000" />
      <polygon points={starPoints(15, 10, 3.8)} fill="#FF0000" />
    </>
  ),
  AU: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <rect width="13" height="10" fill="#012169" />
      <path d="M0,0 13,10 M13,0 0,10" stroke="#FFFFFF" strokeWidth="1.8" />
      <path d="M6.5,0 V10 M0,5 H13" stroke="#FFFFFF" strokeWidth="2.8" />
      <path d="M6.5,0 V10 M0,5 H13" stroke="#C8102E" strokeWidth="1.4" />
      <circle cx="22" cy="6" r="1.1" fill="#FFFFFF" />
      <circle cx="25" cy="10" r="1" fill="#FFFFFF" />
      <circle cx="22" cy="14" r="1.2" fill="#FFFFFF" />
      <circle cx="7" cy="15" r="1.5" fill="#FFFFFF" />
    </>
  ),
  MY: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={(i * 20) / 6.5} width="30" height={20 / 13} fill="#CC0001" />
      ))}
      <rect width="14" height="11" fill="#010066" />
      <circle cx="6.2" cy="5.5" r="3" fill="#FFCC00" />
      <circle cx="7.2" cy="5.5" r="2.4" fill="#010066" />
      <polygon points={starPoints(10.2, 5.5, 1.5)} fill="#FFCC00" />
    </>
  ),
  IN: (
    <>
      {tri('#FF9933', '#FFFFFF', '#138808')}
      <circle cx="15" cy="10" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
    </>
  ),
  CN: (
    <>
      <rect width="30" height="20" fill="#DE2910" />
      <polygon points={starPoints(6.5, 6.5, 3)} fill="#FFDE00" />
      <circle cx="11.5" cy="3.5" r="0.8" fill="#FFDE00" />
      <circle cx="13" cy="6" r="0.8" fill="#FFDE00" />
      <circle cx="12.5" cy="8.8" r="0.8" fill="#FFDE00" />
      <circle cx="10.5" cy="10.8" r="0.8" fill="#FFDE00" />
    </>
  ),
  JP: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <circle cx="15" cy="10" r="5.2" fill="#BC002D" />
    </>
  ),
  GB: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0,0 30,20 M30,0 0,20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0,0 30,20 M30,0 0,20" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.4" />
    </>
  ),
  US: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={(i * 20) / 6.5} width="30" height={20 / 13} fill="#B22234" />
      ))}
      <rect width="13" height="10.77" fill="#3C3B6E" />
      {[2.5, 6.5, 10.5].flatMap((x) =>
        [2.5, 5.4, 8.3].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#FFFFFF" />),
      )}
    </>
  ),
};

interface FlagProps {
  iso: string;
  className?: string;
}

export function Flag({ iso, className }: FlagProps) {
  const art = FLAGS[iso];
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden="true"
      className={cx('h-3.5 w-5.25 shrink-0 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]', className)}
      preserveAspectRatio="none"
    >
      {art ?? <rect width="30" height="20" fill="#CBD5E1" />}
    </svg>
  );
}
