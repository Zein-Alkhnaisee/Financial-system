// كل نظام له بادئة مسار خاصة فيه: /admin للأدمن، و/app للمساهم
export const PATHS = {
  admin: {
    base: '/admin',
    login: '/admin/login',
    forgotPassword: '/admin/forgot-password',
    resetPassword: '/admin/reset-password',
    /** قبول دعوة الانضمام للإدارة (عامة، بالتوكن من رسالة الدعوة) */
    acceptInvite: '/admin/accept-invite',
    home: '/admin/home',
    shareholders: '/admin/shareholders',
    newShareholder: '/admin/shareholders/new',
    capitalAnalysis: '/admin/capital-analysis',
    statements: '/admin/statements',
    profits: '/admin/profits',
    newProfit: '/admin/profits/new',
    profitHistory: '/admin/profits/history',
    requests: '/admin/requests',
    /** إدارة المدفوعات المخطط لها (مؤقت، بانتظار اعتماد مورد الدفع) */
    plannedPayments: '/admin/planned-payments',
    auditLogs: '/admin/audit-logs',
    companies: '/admin/companies',
    settings: '/admin/settings',
    profile: '/admin/profile',
    changeEmail: '/admin/change-email',
    sessionExpired: '/admin/session-expired',
    twoFactor: '/admin/two-factor',
    /** معارض حالات الواجهة (وضع المحاكاة فقط) */
    uiStates: '/admin/ui-states',
    uiConfirmations: '/admin/ui-confirmations',
  },
  /** لوحة مدير المنصة (الشركات نفسها على PATHS.admin.companies) */
  platform: {
    login: '/admin/platform/login',
    forgotPassword: '/admin/platform/forgot-password',
    resetPassword: '/admin/platform/reset-password',
    sessionExpired: '/admin/platform/session-expired',
    account: '/admin/platform/account',
    newCompany: '/admin/companies/new',
    /** الأدمن والدعوات؛ تفاصيل أدمن: adminDetailsPath(id) */
    admins: '/admin/platform/admins',
    inviteAdmin: '/admin/platform/admins/invite',
  },
  shareholder: {
    base: '/app',
    login: '/app/login',
    home: '/app/wallet',
    withdrawProfit: '/app/withdraw-profit',
    reinvest: '/app/reinvest',
    withdrawCapital: '/app/withdraw-capital',
    requests: '/app/requests',
    transactions: '/app/transactions',
    profile: '/app/profile',
  },
};

/** مسار صفحة تفاصيل طلب */
export const adminRequestPath = (requestId: string) =>
  `${PATHS.admin.requests}/${encodeURIComponent(requestId)}`;

/** مسار صفحة تفاصيل أدمن */
export const adminDetailsPath = (adminId: string) => `${PATHS.platform.admins}/${encodeURIComponent(adminId)}`;

export const shareholderEditPath = (shareholderId: string) =>
  `${shareholderDetailsPath(shareholderId)}/edit`;
export const shareholderDepositPath = (shareholderId: string) =>
  `${shareholderDetailsPath(shareholderId)}/deposit`;
export const shareholderAdjustmentPath = (shareholderId: string) =>
  `${shareholderDetailsPath(shareholderId)}/adjustment`;
export const shareholderWalletPath = (shareholderId: string, currency: string) =>
  `${shareholderDetailsPath(shareholderId)}/wallets/${encodeURIComponent(currency)}`;

/** مسار صفحة تفاصيل مساهم */
export const shareholderDetailsPath = (shareholderId: string) =>
  `${PATHS.admin.shareholders}/${encodeURIComponent(shareholderId)}`;

/** مسار صفحة تفاصيل حدث تدقيق */
export const auditLogPath = (entryId: string) => `${PATHS.admin.auditLogs}/${encodeURIComponent(entryId)}`;

export const platformCompanyPath = (companyId: string) => `${PATHS.admin.companies}/${encodeURIComponent(companyId)}`;
export const platformCompanyHistoryPath = (companyId: string) => `${platformCompanyPath(companyId)}/history`;
export const platformCompanyRecoveryPath = (companyId: string) => `${platformCompanyPath(companyId)}/recovery`;
