export interface ProfileExtras {
    companyName: string;
    phone: string;
    lastLogin: { device: string; at: string };
    openSessions: { count: number; description: string };
    passwordChangedAt: string;
    twoFactor: { boundAt: string; remainingBackupCodes: number; totalBackupCodes: number };
}

export const MOCK_PROFILE_EXTRAS: ProfileExtras = {
    companyName: 'اسم الشركة',
    phone: '+963 944 123 456',
    lastLogin: { device: 'Windows', at: '2026-11-19 09:41' },
    openSessions: { count: 2, description: 'هذا الجهاز، وجهاز Windows آخر' },
    passwordChangedAt: '2026-07-02',
    twoFactor: { boundAt: '2026-06-14', remainingBackupCodes: 7, totalBackupCodes: 10 },
};