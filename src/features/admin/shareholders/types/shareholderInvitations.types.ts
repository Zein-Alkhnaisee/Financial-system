/** expired: دعوة قائمة انتهت مهلتها. revoked: أبطلتها دعوة أحدث منها */
export type ShareholderInvitationStatus = 'pending' | 'expired' | 'accepted' | 'cancelled' | 'revoked';

export interface ShareholderInvitation {
  id: string;
  status: ShareholderInvitationStatus;
  phone: string;
  issuedAt: string;
  expiresAt: string;
  issuedBy: string | null;
  cancelledReason: string | null;
}
