import { LockKeyhole, LockKeyholeOpen } from 'lucide-react';

/** قفل فوق العنوان: تكتمل حلقته مع اكتمال البيانات ثم ينفتح، وتدور أثناء الدخول (زخرفي) */
export function LoginLock({ progress, busy }: { progress: 0 | 0.5 | 1; busy: boolean }) {
  const open = progress === 1;
  const Icon = open ? LockKeyholeOpen : LockKeyhole;
  return (
    <span className="rl-lock mb-4" data-open={open || undefined} data-busy={busy || undefined} aria-hidden="true">
      <svg viewBox="0 0 72 72" fill="none" strokeWidth="3" strokeLinecap="round">
        <circle cx="36" cy="36" r="33" stroke="var(--border)" />
        <circle className="rl-lock-ring" cx="36" cy="36" r="33" pathLength="1" strokeDasharray="1" strokeDashoffset={busy ? 0.7 : 1 - progress} />
      </svg>
      <span key={String(open)} className="rl-lock-face"><Icon size={24} /></span>
    </span>
  );
}
