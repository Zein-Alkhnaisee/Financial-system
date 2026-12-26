import { Facts, PlatformButton, PlatformStatus, Tile } from '@/features/platform';
import type { SuperAdminInvitee } from '../types/companies.types.ts';
import type { InviteMode } from './InviteSuperAdminDialog.tsx';

/**
 * دعوة السوبر أدمن لشركة نشطة لم يُفعَّل حسابه فيها (PA11).
 * المبلغ المدفوع وتعديل بيانات الشركة في التصميم لا endpoint لهما بعد، ورقم التواصل أُلغي بقرار.
 */
export function AwaitingSuperAdmin({ invitee, loading, onInvite }: { invitee: SuperAdminInvitee | null; loading: boolean; onInvite: (mode: InviteMode) => void }) {
  const known = !!invitee || loading;
  const unknown = loading ? '…' : '—';
  return (
    <Tile
      title="دعوة السوبر أدمن"
      text={known
        ? 'أُنشئت الشركة وصدرت الدعوة على البريد الإلكتروني. لا ينشأ حساب السوبر أدمن إلا عند قبولها.'
        : 'لم نجد بيانات الدعوة السابقة لهذه الشركة. أرسل دعوة بالاسم والبريد، ولا ينشأ حساب السوبر أدمن إلا عند قبولها.'}
      action={<PlatformStatus pill kind="pending" label="بانتظار التفعيل" />}
    >
      <Facts rows={[
        ['الاسم', invitee?.name ?? unknown],
        [invitee?.fromRequest ? 'البريد الإلكتروني (كما في طلب الإنشاء)' : 'البريد الإلكتروني', invitee ? <bdi key="email" dir="ltr" className="break-all">{invitee.email}</bdi> : unknown],
      ]} />
      <div className="mt-6 flex flex-wrap gap-3 max-[479px]:[&>button]:w-full">
        {known ? (
          <>
            <PlatformButton variant="primary" disabled={loading} onClick={() => onInvite('resend')}>إعادة إرسال الدعوة</PlatformButton>
            <PlatformButton variant="secondary" disabled={loading} onClick={() => onInvite('replace')}>استبدال البريد الإلكتروني</PlatformButton>
          </>
        ) : (
          <PlatformButton variant="primary" onClick={() => onInvite('first')}>إرسال دعوة</PlatformButton>
        )}
      </div>
    </Tile>
  );
}
