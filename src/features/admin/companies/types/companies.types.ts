export type PlatformCompanyStatus = 'active' | 'suspended';

export interface CompanyStatusEvent {
  action: 'created' | 'suspended' | 'reactivated';
  statusAfter: PlatformCompanyStatus;
  /** ISO محلي: YYYY-MM-DDTHH:mm */
  at: string;
  actor: string;
  reason: string;
}

/** بيانات إدارية فقط: لا مساهمين ولا أرقام مالية */
export interface PlatformCompany {
  id: string;
  name: string;
  slug: string;
  superAdminName: string;
  superAdminEmail: string;
  /** العدّادان ووقتهما null قبل أول عدّ */
  shareholdersCount: number | null;
  adminsCount: number | null;
  createdAt: string;
  updatedAt: string | null;
  status: PlatformCompanyStatus;
  /** الأحدث أولًا */
  history: CompanyStatusEvent[];
}

export interface PlatformCompaniesOverview {
  totalCompanies: number;
  activeCompanies: number;
  suspendedCompanies: number;
  generatedAt: string;
  companies: PlatformCompany[];
}

export interface CreateCompanyInput {
  name: string;
  slug: string;
  superAdminName: string;
  superAdminEmail: string;
}

export type CompanyRequestStatus = 'queued' | 'provisioning' | 'completed' | 'failed' | 'cancelled';

/** طلب إنشاء شركة: ينفّذه الخادم في الخلفية ثم يرسل دعوة السوبر أدمن */
export interface CompanyRequest extends CreateCompanyInput {
  id: string;
  status: CompanyRequestStatus;
  error: { code: string; message: string } | null;
  /** null قبل إنشاء الشركة نفسها */
  companyId: string | null;
  requestedBy: string | null;
  attempts: number;
  cancelledReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface CompanyRequestsPageData {
  requests: CompanyRequest[];
  total: number;
  lastPage: number;
}

/** المدعو سوبر أدمن للشركة */
export interface SuperAdminInvitee {
  name: string;
  email: string;
  /** من طلب الإنشاء لا من آخر دعوة: قد يكون البريد استُبدل بعده */
  fromRequest: boolean;
}

export interface SuperAdminInvitation {
  name: string;
  email: string;
  expiresAt: string;
}

/** نتيجة نقل حساب السوبر أدمن إلى بريد جديد */
export interface SuperAdminRecovery {
  name: string;
  email: string;
  /** آخر صلاحية رابط تعيين كلمة المرور */
  linkExpiresAt: string;
}
