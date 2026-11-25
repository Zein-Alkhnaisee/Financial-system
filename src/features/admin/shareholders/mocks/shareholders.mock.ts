import type { ShareholdersOverviewData } from '../types/shareholders.types.ts';

export const MOCK_SHAREHOLDERS_OVERVIEW: ShareholdersOverviewData = {
  activeCount: 126,
  suspendedCount: 2,
  totalCount: 128,
  totalCapital: [
    { currency: 'USD', amount: '1780500.00' },
    { currency: 'EUR', amount: '60000.00' },
    { currency: 'GOLD', amount: '1250.00' },
  ],
  availableProfit: [
    { currency: 'USD', amount: '93100.07' },
    { currency: 'EUR', amount: '3212.33' },
    { currency: 'GOLD', amount: '31.40' },
  ],
  shareholders: [
    {
      id: 'sh-1',
      name: 'سامر خليل',
      phone: '+963 944 100 012',
      accountNumber: '101000012',
      joinedAt: '2024-03-12',
      status: 'active',
      wallets: [{ currency: 'USD', capital: '45000.00', profit: '3127.08' }],
    },
    {
      id: 'sh-2',
      name: 'رنا الحسن',
      phone: '+963 944 100 246',
      accountNumber: '101000246',
      joinedAt: '2024-06-01',
      status: 'active',
      wallets: [{ currency: 'USD', capital: '12000.00', profit: '834.20' }],
    },
    {
      id: 'sh-3',
      name: 'مازن العلي',
      phone: '+963 944 100 305',
      accountNumber: '101000305',
      joinedAt: '2024-09-18',
      status: 'suspended',
      wallets: [{ currency: 'USD', capital: '8000.00', profit: '0.00' }],
    },
    {
      id: 'sh-4',
      name: 'لينا يوسف',
      phone: '+90 532 100 0097',
      accountNumber: '101000097',
      joinedAt: '2025-01-05',
      status: 'active',
      wallets: [{ currency: 'EUR', capital: '25500.50', profit: '1602.33' }],
    },
    {
      id: 'sh-5',
      name: 'عمر الشامي',
      phone: '+963 944 100 118',
      accountNumber: '101000118',
      joinedAt: '2025-02-20',
      status: 'active',
      wallets: [
        { currency: 'USD', capital: '60000.00', profit: '4210.90' },
        { currency: 'GOLD', capital: '50.00', profit: '1.25' },
      ],
    },
    {
      id: 'sh-6',
      name: 'هبة النجار',
      phone: '+90 532 100 0163',
      accountNumber: '101000163',
      joinedAt: '2025-05-14',
      status: 'active',
      wallets: [
        { currency: 'EUR', capital: '15000.00', profit: '512.75' },
        { currency: 'USD', capital: '5000.00', profit: '120.00' },
      ],
    },
    {
      id: 'sh-7',
      name: 'خالد درويش',
      phone: '+963 944 100 512',
      accountNumber: '101000512',
      joinedAt: '2025-08-30',
      status: 'suspended',
      wallets: [{ currency: 'USD', capital: '5000.00', profit: '61.40' }],
    },
  ],
};

export const MOCK_SHAREHOLDERS_EMPTY: ShareholdersOverviewData = {
  activeCount: 0,
  suspendedCount: 0,
  totalCount: 0,
  totalCapital: [],
  availableProfit: [],
  shareholders: [],
};
