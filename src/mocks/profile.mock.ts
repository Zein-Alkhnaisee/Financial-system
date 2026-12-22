export interface ProfileExtras {
    companyName: string;
    phone: string;
    lastLogin: { device: string; at: string };
    openSessions: { count: number; description: string };
    passwordChangedAt: string;
}

export const MOCK_PROFILE_EXTRAS: ProfileExtras = {
    companyName: 'اسم الشركة',
    phone: '+963 944 123 456',
    lastLogin: { device: 'Windows', at: '2026-11-19 09:41' },
    openSessions: { count: 2, description: 'هذا الجهاز، وجهاز Windows آخر' },
    passwordChangedAt: '2026-07-02',
};