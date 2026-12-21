import { Circle, CircleCheck } from 'lucide-react';
import { AUTH_PANEL } from '@/layouts/AuthLayout';
import { RESET_PASSWORD_RULES } from '../schemas/authSchemas.ts';

const LEVELS = [
  { label: '—', text: 'text-text-muted', bar: 'bg-border' },
  { label: 'ضعيفة', text: 'text-danger', bar: 'bg-danger' },
  { label: 'متوسطة', text: 'text-warning', bar: 'bg-accent' },
  { label: 'قوية', text: 'text-success', bar: 'bg-success' },
  { label: 'قوية جدًا', text: 'text-success', bar: 'bg-success' },
];

/** مقياس القوة = عدد الشروط المستوفاة من RESET_PASSWORD_RULES */
export function PasswordStrength({ value }: { value: string }) {
  const passed = RESET_PASSWORD_RULES.map((rule) => rule.test(value));
  const score = passed.filter(Boolean).length;
  const level = LEVELS[score];

  return (
    <div className={`${AUTH_PANEL} flex flex-col gap-3 text-xs/4.5`}>
      <div className="flex items-center justify-between gap-2" aria-live="polite">
        <span className="font-medium text-text">قوة كلمة المرور</span>
        <span className={`font-medium ${level.text}`}>{level.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {RESET_PASSWORD_RULES.map((rule, i) => (
          <span key={rule.id} className={`h-1 rounded-full transition-colors ${i < score ? level.bar : 'bg-border'}`} />
        ))}
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-2 p-0 sm:grid-cols-2">
        {RESET_PASSWORD_RULES.map((rule, i) => {
          const Icon = passed[i] ? CircleCheck : Circle;
          return (
            <li key={rule.id} className={`flex items-center gap-1.5 ${passed[i] ? 'text-success' : 'text-text-muted'}`}>
              <Icon size={14} className="flex-none" aria-hidden="true" />
              {rule.label}
              <span className="sr-only">{passed[i] ? '(مستوفى)' : '(غير مستوفى)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
