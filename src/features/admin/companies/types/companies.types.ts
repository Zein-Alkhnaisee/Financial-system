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
  /** null: الخادم لا يرجعها */
  shareholdersCount: number | null;
  adminsCount: number | null;
  createdAt: string;
  updatedAt: string;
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
