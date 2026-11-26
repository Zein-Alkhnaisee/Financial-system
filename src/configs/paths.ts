// كل نظام له بادئة مسار خاصة فيه: /admin للأدمن، و/app للمساهم
export const PATHS = {
  admin: {
    base: '/admin',
    login: '/admin/login',
    forgotPassword: '/admin/forgot-password',
    resetPassword: '/admin/reset-password',
    home: '/admin/home',
    shareholders: '/admin/shareholders',
    newShareholder: '/admin/shareholders/new',
    capitalAnalysis: '/admin/capital-analysis',
    statements: '/admin/statements',
    profits: '/admin/profits',
    newProfit: '/admin/profits/new',
    requests: '/admin/requests',
    security: '/admin/security',
    /** تفاصيل أدمن: `${adminDetails}/:adminId` — استخدم adminDetailsPath(id) */
    adminDetails: '/admin/security/admins',
    auditLogs: '/admin/audit-logs',
    companies: '/admin/companies',
    settings: '/admin/settings',
    profile: '/admin/profile',
    twoFactor: '/admin/two-factor',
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

/** مسار صفحة تفاصيل أدمن */
export const adminDetailsPath = (adminId: string) => `${PATHS.admin.adminDetails}/${encodeURIComponent(adminId)}`;

/** مسار صفحة تفاصيل مساهم */
export const shareholderDetailsPath = (shareholderId: string) =>
  `${PATHS.admin.shareholders}/${encodeURIComponent(shareholderId)}`;
