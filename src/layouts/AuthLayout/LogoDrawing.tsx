import { useId } from 'react';
import { LOGO_SHAPES } from '@/ui';

/** قطعتا حرف R من شعار الشركة. brush: خط وسط القطعة، تمرّ عليه الفرشاة فتكشف التعبئة */
const PARTS = [
  {
    key: 'top',
    shape: LOGO_SHAPES.top,
    brush: 'M4 47L190 47A58 58 0 0 1 184 164L146 160',
    from: '#8DBBFF',
    line: '#A9CCFF',
  },
  {
    key: 'leg',
    shape: LOGO_SHAPES.leg,
    brush: 'M142 284C70 304 47 250 47 206C47 170 75 150 108 150C135 150 150 162 163 176L245 262Q260 277 294 272',
    from: '#F7BC46',
    line: '#FAD48A',
  },
];

/** شعار الشركة خلفيةً للوحة الدخول: يُرسم محيطه ثم يمتلئ عند فتح الصفحة، وبعدها تمر عليه لمعة هادئة (زخرفي فقط) */
export function LogoDrawing({ className = '' }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 295 313" fill="none" aria-hidden="true" className={`rl-logo pointer-events-none ${className}`}>
      <defs>
        {PARTS.map(({ key, shape, brush, from }) => (
          <g key={key}>
            <linearGradient id={`${id}${key}-fill`} x1="0" y1="0" x2="0.7" y2="1">
              <stop stopColor={from} stopOpacity="0.36" />
              <stop offset="1" stopColor={from} stopOpacity="0.1" />
            </linearGradient>
            <clipPath id={`${id}${key}-clip`}><path d={shape} /></clipPath>
            <mask id={`${id}${key}-brush`} maskUnits="userSpaceOnUse" x="-10" y="0" width="320" height="330">
              <path d={brush} pathLength={1} stroke="#fff" strokeWidth="84" className={`rl-logo-draw rl-logo-${key} rl-logo-brush`} />
            </mask>
          </g>
        ))}
      </defs>
      {PARTS.map(({ key, shape, line }) => (
        <g key={key}>
          <g mask={`url(#${id}${key}-brush)`}>
            {/* نسخة مزاحة داخل القطعة تعطي سماكة الزجاج */}
            <path d={shape} fill={`url(#${id}${key}-fill)`} />
            <g clipPath={`url(#${id}${key}-clip)`}><path d={shape} transform="translate(9 14)" fill="#0A1F51" fillOpacity="0.16" stroke={line} strokeOpacity="0.22" strokeWidth="0.8" /></g>
          </g>
          <path d={shape} pathLength={1} stroke={line} strokeOpacity="0.5" strokeWidth="1" strokeLinejoin="round" className={`rl-logo-draw rl-logo-${key}`} />
          <path d={shape} pathLength={1} stroke="#fff" strokeWidth="1.4" strokeLinecap="round" className={`rl-logo-glint rl-logo-${key}`} />
        </g>
      ))}
    </svg>
  );
}
