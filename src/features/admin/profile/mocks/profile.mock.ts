export interface ProfileSession {
    id: string;
    device: string;
    ip: string;
    lastActive: string;
    current: boolean;
}

export interface ProfileExtras {
    companyName: string;
    phone: string;
    lastLogin: { device: string; at: string };
    openSessions: { count: number; description: string };
    passwordChangedAt: string;
    passwordStrength: string;
    sessions: ProfileSession[];
    twoFactor: { boundAt: string; remainingBackupCodes: number; totalBackupCodes: number };
}

export const MOCK_PROFILE_EXTRAS: ProfileExtras = {
    companyName: 'اسم الشركة',
    phone: '+963 944 123 456',
    lastLogin: { device: 'Windows', at: '2026-11-19 09:41' },
    openSessions: { count: 2, description: 'هذا الجهاز، وجهاز Windows آخر' },
    passwordChangedAt: '2026-07-02',
    passwordStrength: 'قوية',
    sessions: [
        { id: 'desktop', device: 'REEMLINK Desktop · macOS', ip: '185.44.12.90', lastActive: 'نشط الآن', current: true },
        { id: 'chrome', device: 'Chrome · Windows 11', ip: '185.44.12.14', lastActive: 'قبل ساعتين', current: false },
    ],
    twoFactor: { boundAt: '2026-06-14', remainingBackupCodes: 7, totalBackupCodes: 8 },
};