import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { MOCK_CAPITAL_BY_CURRENCY } from '../mocks/capitalAnalysis.mock.ts';
import { computeCapitalAnalysis } from '../utils/capitalAnalysisMath.ts';
import { CapitalAnalysisPage } from './CapitalAnalysisPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderCapitalAnalysis(options?: { email?: string; search?: string; permissions?: string[] }) {
  const email = options?.email ?? 'super-a@reemlink.test';
  const session = mockAdminSession(email);
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: options?.permissions ?? session.permissions,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/capital-analysis${options?.search ?? ''}`]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<p>admin-home</p>} />
            <Route path="capital-analysis" element={<CapitalAnalysisPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('computeCapitalAnalysis', () => {
  it('يحسب مجاميع ونسب الدولار واليورو والذهب بدقة نصية دون أخطاء عشرية', () => {
    const usd = computeCapitalAnalysis('USD', MOCK_CAPITAL_BY_CURRENCY.USD);
    expect(usd.totalCapital).toBe('1780500.00');
    expect(usd.shareholdersCount).toBe(112);
    expect(usd.largestSharePercentText).toBe('3.37%');
    expect(usd.largestShareholderName).toBe('عمر الشامي');
    expect(usd.topConcentrationCount).toBe(10);
    expect(usd.topConcentrationPercentText).toBe('17.07%');
    expect(usd.remainingShareholdersCount).toBe(102);
    expect(usd.hasOthersSlice).toBe(true);
    expect(usd.slices).toHaveLength(6);
    expect(usd.slices[5].sharePercentText).toBe('88.61%');
    expect(usd.slices[5].othersCount).toBe(107);

    const eur = computeCapitalAnalysis('EUR', MOCK_CAPITAL_BY_CURRENCY.EUR);
    expect(eur.totalCapital).toBe('60000.00');
    expect(eur.shareholdersCount).toBe(5);
    expect(eur.largestSharePercentText).toBe('42.50%');
    expect(eur.topConcentrationCount).toBe(3);
    expect(eur.topConcentrationPercentText).toBe('82.50%');
    expect(eur.remainingShareholdersCount).toBe(0);
    expect(eur.hasOthersSlice).toBe(false);
    expect(eur.slices).toHaveLength(5);

    const gold = computeCapitalAnalysis('GOLD', MOCK_CAPITAL_BY_CURRENCY.GOLD);
    expect(gold.totalCapital).toBe('1250.00');
    expect(gold.shareholdersCount).toBe(16);
    expect(gold.largestSharePercentText).toBe('28.80%');
    expect(gold.topConcentrationCount).toBe(10);
    expect(gold.topConcentrationPercentText).toBe('88.88%');
    expect(gold.remainingShareholdersCount).toBe(6);
    expect(gold.hasOthersSlice).toBe(true);
    expect(gold.slices[5].sharePercentText).toBe('29.20%');
    expect(gold.slices[5].othersCount).toBe(11);
  });
});

describe('CapitalAnalysisPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('يعرض تحليل الدولار افتراضيًا بالمؤشرات ومخطط التوزّع والجدول المرتّب', async () => {
    renderCapitalAnalysis();
    expect(await screen.findByText('أكبر خمسة مساهمين، والباقون مجتمعين')).toBeInTheDocument();
    expect(screen.getAllByText('1,780,500.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('أكبر خمسة مساهمين، والباقون مجتمعين')).toBeInTheDocument();
    expect(screen.getByText('الباقون (107 مساهمًا)')).toBeInTheDocument();
    expect(screen.getByText('88.61%')).toBeInTheDocument();
  });

  it('التبديل إلى اليورو يعرض كل المساهمين (5) ومبلغ مهلة السحب وتاريخ استحقاقه', async () => {
    renderCapitalAnalysis();
    await screen.findByText('أكبر خمسة مساهمين، والباقون مجتمعين');

    fireEvent.change(screen.getByLabelText('العملة'), { target: { value: 'EUR' } });

    expect(await screen.findByText('كل المساهمين بهذه العملة')).toBeInTheDocument();
    expect(screen.getAllByText('60,000.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('5,000.00')).toBeInTheDocument();
    expect(screen.getByText('يستحق 13-12-2026')).toBeInTheDocument();
  });

  it('التبديل إلى الذهب يعرض بيانات الـ 16 مساهمًا ونسبة أكبر 10 مساهمين', async () => {
    renderCapitalAnalysis();
    await screen.findByText('أكبر خمسة مساهمين، والباقون مجتمعين');

    fireEvent.change(screen.getByLabelText('العملة'), { target: { value: 'GOLD' } });

    expect(await screen.findByText('الباقون (11 مساهمًا)')).toBeInTheDocument();
    expect(screen.getAllByText('1,250.00').length).toBeGreaterThanOrEqual(1);
  });

  it('حالات المعاينة: التحميل والفراغ والخطأ', async () => {
    const loadingView = renderCapitalAnalysis({ search: '?preview=loading' });
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    loadingView.unmount();

    const emptyView = renderCapitalAnalysis({ search: '?preview=empty' });
    expect(await screen.findByText('لا يوجد مساهمون نشطون بهذه العملة')).toBeInTheDocument();
    emptyView.unmount();

    renderCapitalAnalysis({ search: '?preview=error' });
    expect(await screen.findByText('تعذّر تحميل تحليل رؤوس الأموال')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument();
  });

  it('بدون صلاحية عرض المساهمين يعرض رسالة المنع', () => {
    renderCapitalAnalysis({ permissions: [] });
    expect(screen.getByText('لا تملك صلاحية عرض تحليل رؤوس الأموال')).toBeInTheDocument();
  });

  it('بطاقات كل عملة تعرض رأس المال والأرباح الموزعة، والفترة تغيّر الأرباح', async () => {
    renderCapitalAnalysis();
    expect(await screen.findByText('93,100.07')).toBeInTheDocument();
    expect(screen.getByText('5,712.93')).toBeInTheDocument();
    expect(screen.getByText('31.40')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('من تاريخ'), { target: { value: '2026-07-01' } });
    expect(await screen.findByText('32,000.00')).toBeInTheDocument();
    expect(screen.queryByText('93,100.07')).toBeNull();
  });

  it('أزرار التصدير ظاهرة', async () => {
    renderCapitalAnalysis();
    expect(await screen.findByRole('button', { name: 'تصدير PDF' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تصدير Excel' })).toBeInTheDocument();
  });
});
