import { Alert } from '@/design-system';
import { AUTH_NOTICES, type AuthNoticeKey } from './authNotices.ts';

export function AuthNotice({ notice }: { notice: AuthNoticeKey }) {
  const { tone, title, body } = AUTH_NOTICES[notice];
  return (
    <div className="auth-notice">
      <Alert tone={tone} title={title}>{body}</Alert>
    </div>
  );
}
