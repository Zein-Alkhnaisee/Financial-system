import type { ShareholderInvitation } from '../types/shareholderInvitations.types.ts';
import { toStamp } from '@/api';

const ISSUER = 'سامر خليل';

/** عمر الشامي (sh-5): دعوة سارية وأخرى أبطلتها. رنا (sh-2): قبلت دعوتها. الباقون بلا دعوات */
const seed = (): Record<string, ShareholderInvitation[]> => ({
  'sh-5': [
    { id: 'inv-2', status: 'pending', phone: '+963 944 100 118', issuedAt: '2026-12-25 10:00', expiresAt: '2026-12-27 10:00', issuedBy: ISSUER, cancelledReason: null },
    { id: 'inv-1', status: 'revoked', phone: '+963 944 100 118', issuedAt: '2026-12-20 10:00', expiresAt: '2026-12-22 10:00', issuedBy: ISSUER, cancelledReason: null },
  ],
  'sh-2': [
    { id: 'inv-0', status: 'accepted', phone: '+963 944 100 246', issuedAt: '2026-11-02 09:00', expiresAt: '2026-11-04 09:00', issuedBy: ISSUER, cancelledReason: null },
  ],
});

let store = seed();
let sequence = 100;

export function resetMockInvitations(): void {
  store = seed();
}

export const mockInvitationsOf = (shareholderId: string): ShareholderInvitation[] => store[shareholderId] ?? [];

export function setMockInvitations(shareholderId: string, list: ShareholderInvitation[]): void {
  store = { ...store, [shareholderId]: list };
}

/** يصدر دعوة جديدة ويبطل القائمة إن وُجدت */
export function issueMockInvitation(shareholderId: string, phone: string): ShareholderInvitation {
  const now = Date.now();
  const invitation: ShareholderInvitation = {
    id: `inv-${sequence++}`,
    status: 'pending',
    phone,
    issuedAt: toStamp(new Date(now).toISOString()),
    expiresAt: toStamp(new Date(now + 48 * 3_600_000).toISOString()),
    issuedBy: ISSUER,
    cancelledReason: null,
  };
  const previous = mockInvitationsOf(shareholderId).map((i) =>
    i.status === 'pending' || i.status === 'expired' ? { ...i, status: 'revoked' as const } : i,
  );
  setMockInvitations(shareholderId, [invitation, ...previous]);
  return invitation;
}
