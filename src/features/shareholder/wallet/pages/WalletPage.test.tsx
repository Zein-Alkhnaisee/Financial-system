import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsMenu } from '../components/NotificationsMenu.tsx';
import { resetWalletMockState } from '../services/walletService.ts';
import { WalletPage } from './WalletPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

const wrap = (ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter>{ui}</MemoryRouter>
  </QueryClientProvider>
);

describe('محفظة المساهم', () => {
  beforeEach(() => resetWalletMockState());

  it('تعرض الإجمالي والرأس والربح والمحجوز', async () => {
    render(wrap(<WalletPage />));
    expect(await screen.findByTestId('total-balance')).toHaveTextContent('13,313.74');
    const hero = screen.getByRole('region', { name: 'ملخص المحفظة' });
    expect(within(hero).getByText('12,000.00')).toBeInTheDocument();
    expect(within(hero).getByText('1,313.74')).toBeInTheDocument();
    expect(within(hero).getByText('200.00')).toBeInTheDocument();
    expect(within(hero).getByText('9.9%')).toBeInTheDocument();
  });

  it('المتاح للسحب والأرباح الشهرية وآخر الحركات', async () => {
    render(wrap(<WalletPage />));
    await screen.findByTestId('total-balance');
    expect(screen.getByText('1,113.74')).toBeInTheDocument();
    expect(screen.getByText('+702.89')).toBeInTheDocument();
    expect(screen.getByText('تشرين 2')).toBeInTheDocument();
    expect(screen.getAllByText('أرباح موزّعة')).toHaveLength(3);
    expect(screen.getByText('إيداع رأس مال')).toBeInTheDocument();
  });

  it('شريط الطلب المعلّق يعرض المرجع', async () => {
    render(wrap(<WalletPage />));
    expect(await screen.findByText('سحب ربح قيد المراجعة')).toBeInTheDocument();
    expect(screen.getByText('REQ-412')).toBeInTheDocument();
  });
});

describe('قائمة الإشعارات', () => {
  beforeEach(() => resetWalletMockState());

  it('تعرض عدد غير المقروء وتعلّم الكل كمقروء', async () => {
    render(wrap(<NotificationsMenu />));
    const bell = await screen.findByRole('button', { name: 'الإشعارات (1 غير مقروءة)' });
    fireEvent.click(bell);
    fireEvent.click(screen.getByRole('button', { name: 'تعليم الكل كمقروء' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'الإشعارات' })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'تعليم الكل كمقروء' })).toBeDisabled();
  });
});
