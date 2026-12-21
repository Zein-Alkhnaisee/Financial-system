import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERM, type Permission } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { resetShareholdersMockState } from '../services/shareholdersApi.ts';
import { AddShareholderPage } from './AddShareholderPage.tsx';
import { ShareholderDetailsPage } from './ShareholderDetailsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPage(permissions: Permission[] = Object.values(PERM)) {
  useAuthStore.setState({
    token: 'mock-token',
    role: 'admin',
    user: { id: 'adm-1', name: 'سامر خليل', email: 'super-a@reemlink.test' },
    permissions,
  });

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/admin/shareholders/new']}>
        <Routes>
          <Route path="/admin/shareholders/new" element={<AddShareholderPage />} />
          <Route path="/admin/shareholders/:shareholderId" element={<ShareholderDetailsPage />} />
          <Route path="/admin/shareholders" element={<div>قائمة المساهمين</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة إضافة مساهم (/admin/shareholders/new — 02.01)', () => {
  beforeEach(() => {
    resetShareholdersMockState();
  });

  function fillBasic(name: string, phone: string) {
    fireEvent.change(screen.getByLabelText('الاسم الكامل'), { target: { value: name } });
    fireEvent.change(screen.getByLabelText('رقم الهاتف'), { target: { value: phone } });
    fireEvent.change(screen.getByLabelText('تاريخ الانضمام'), { target: { value: '2026-11-12' } });
  }

  const submit = () =>
    fireEvent.click(screen.getByRole('button', { name: 'حفظ وإنشاء المساهم' }));

  it('تضيف مساهمًا برأس مال بعملتين بعد التأكيد وتفتح ملفه', async () => {
    renderPage();
    fillBasic('نور قاسم', '944 123 456');
    fireEvent.change(screen.getByLabelText('المبلغ الافتتاحي'), { target: { value: '10000' } });
    fireEvent.click(screen.getByRole('button', { name: '+ إضافة عملة' }));
    fireEvent.change(screen.getAllByLabelText('المبلغ الافتتاحي')[1], { target: { value: '250' } });
    submit();

    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('10,000.00')).toBeTruthy();
    expect(within(dialog).getByText('250.00')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'حفظ وإنشاء المساهم' }));

    expect(await screen.findByText('تمت إضافة المساهم')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'فتح صفحة المساهم' }));
    expect(await screen.findByRole('region', { name: 'محفظة الدولار الأمريكي (USD)' })).toBeTruthy();
    expect((await screen.findAllByText('10,000.00')).length).toBeGreaterThan(0);
  });

  it('تحفظ مباشرة بدون تأكيد عند ترك رأس المال فارغًا', async () => {
    renderPage();
    fillBasic('كريم المنصور', '944 888 777');
    submit();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(await screen.findByText('تمت إضافة المساهم')).toBeTruthy();
    expect(screen.getByText(/يمكنك تسجيل أول إيداع لرأس ماله لاحقًا/)).toBeTruthy();
  });

  it('ترفض مبلغًا سالبًا ولا تحفظ', () => {
    renderPage();
    fillBasic('سالب تجربة', '944 888 111');
    fireEvent.change(screen.getByLabelText('المبلغ الافتتاحي'), { target: { value: '-5' } });
    submit();
    expect(screen.getByText(/أدخل مبلغًا صحيحًا غير سالب/)).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('تمنع تكرار رقم هاتف مسجّل وتعرض رابطًا لملفه', () => {
    renderPage();
    fillBasic('تجربة تكرار', '944 100 246');
    submit();
    expect(screen.getByText(/هذا الرقم مسجّل لمساهم آخر/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /عرض ملفه \(رنا الحسن\)/ })).toBeTruthy();
  });

  it('تمنع الدخول للأدمن الذي لا يملك صلاحية إضافة مساهم', () => {
    renderPage([PERM.shareholdersView]);
    expect(screen.getByText('ليس لديك صلاحية إضافة مساهم')).toBeTruthy();
  });
});
