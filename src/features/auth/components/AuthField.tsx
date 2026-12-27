import { useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { CircleCheck, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { cx } from '@/ui';

const KINDS = {
  email: { icon: Mail, type: 'email', ltr: true },
  password: { icon: LockKeyhole, type: 'password', ltr: true },
  name: { icon: UserRound, type: 'text', ltr: false },
} as const;

interface AuthFieldProps {
  id: string;
  name: string;
  label: string;
  kind: keyof typeof KINDS;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
  hint?: string;
  error?: string;
}

/** حقل شاشات دخول الأدمن: اسمه داخله ويرتفع عند الكتابة، وأيقونته تتلوّن عند التركيز (الحركة في .rl-field) */
export function AuthField({ id, name, label, kind, value, onChange, autoComplete, hint, error }: AuthFieldProps) {
  const [shown, setShown] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const { icon: Icon, type, ltr } = KINDS[kind];
  const isPassword = kind === 'password';
  const Toggle = shown ? EyeOff : Eye;
  const message = error ?? (capsLock ? 'زر الأحرف الكبيرة (Caps Lock) مفعّل.' : hint);
  const onKey = isPassword ? (e: KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState('CapsLock')) : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="rl-field" data-invalid={error ? '' : undefined}>
        <input
          id={id}
          name={name}
          type={isPassword && shown ? 'text' : type}
          dir={ltr ? 'ltr' : undefined}
          placeholder=" "
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onKeyDown={onKey}
          onKeyUp={onKey}
          onBlur={() => setCapsLock(false)}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-hint` : undefined}
        />
        <label htmlFor={id}>{label}</label>
        <span className="rl-field-icon" aria-hidden="true"><Icon size={18} /></span>
        {kind === 'email' && <CircleCheck size={20} className="rl-field-check" aria-hidden="true" />}
        {isPassword && (
          <button
            type="button"
            aria-label={shown ? 'إخفاء المحتوى' : 'إظهار المحتوى'}
            aria-controls={id}
            aria-pressed={shown}
            onClick={() => setShown((v) => !v)}
            className="absolute top-3 left-2.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-text-muted hover:bg-primary-soft hover:text-primary-text"
          >
            <Toggle size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {message && <span id={`${id}-hint`} className={cx('px-1 text-xs/4.5', error ? 'text-danger' : capsLock ? 'text-warning' : 'text-text-muted')}>{message}</span>}
    </div>
  );
}
