export type PlatformCompanyStatus = 'active' | 'suspended';

export interface PlatformCompany {
  id: string;
  name: string;
  superAdminName: string;
  superAdminEmail: string;
  shareholdersCount: number;
  adminsCount: number;
  createdAt: string;
  status: PlatformCompanyStatus;
}

export interface PlatformCompaniesOverview {
  totalCompanies: number;
  activeCompanies: number;
  suspendedCompanies: number;
  totalShareholders: number;
  totalAdmins: number;
  companies: PlatformCompany[];
}
