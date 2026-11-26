import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERM, type Permission } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { resetShareholdersMockState } from '../services/shareholdersApi.ts';
import { AddShareholderPage } from './AddShareholderPage.tsx';
import { ShareholderDetailsPage } from './ShareholderDetailsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderWizard(permissions: Permission[] = Object.values(PERM)) {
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

describe('شاشة إضافة مساهم بثلاث خطوات (/admin/shareholders/new — F11)', () => {
  beforeEach(() => {
    resetShareholdersMockState();
  });

  it('تُكمل الخطوات الثلاث وتضيف المساهم برأس مال أولي وتفتح ملفه الجديد', async () => {
    renderWizard();

    // الخطوة 1: البيانات الأساسية
    fireEvent.change(screen.getByLabelText('الاسم الكامل'), { target: { value: 'نور قاسم' } });
    fireEvent.change(screen.getByLabelText('رقم الهاتف'), { target: { value: '944 123 456' } });
    fireEvent.change(screen.getByLabelText('تاريخ الانضمام'), { target: { value: '2026-11-12' } });
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));

    // الخطوة 2: رأس المال
    expect(screen.getByRole('heading', { name: 'رأس المال' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('مبلغ الإيداع الأول'), { target: { value: '10000.00' } });
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));

    // الخطوة 3: المراجعة
    expect(screen.getByRole('heading', { name: 'المراجعة' })).toBeTruthy();
    expect(screen.getByText('نور قاسم')).toBeTruthy();
    expect(screen.getByText('+963 944 123 456')).toBeTruthy();
    expect(screen.getByText('10,000.00')).toBeTruthy();
    expect(
      screen.getByText('بعد الحفظ لا يمكن تعديل تاريخ الانضمام، ولا حذف حركة الإيداع الأول.'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'إضافة المساهم' }));

    // شاشة النجاح
    expect(await screen.findByText('تمت إضافة المساهم')).toBeTruthy();
    expect(screen.getByText(/نور قاسم صار في قائمة المساهمين برأس مال/)).toBeTruthy();

    // فتح صفحة المساهم الجديد يتحقق من وجوده بالمحفظة
    fireEvent.click(screen.getByRole('button', { name: 'فتح صفحة المساهم' }));
    expect(await screen.findByText('محفظة الدولار الأمريكي (USD)')).toBeTruthy();
    expect((await screen.findAllByText('10,000.00')).length).toBeGreaterThan(0);
  });

  it('تسمح بإضافة مساهم بدون إيداع أولي (ترك المبلغ فارغًا)', async () => {
    renderWizard();

    fireEvent.change(screen.getByLabelText('الاسم الكامل'), { target: { value: 'كريم المنصور' } });
    fireEvent.change(screen.getByLabelText('رقم الهاتف'), { target: { value: '944 888 777' } });
    fireEvent.change(screen.getByLabelText('تاريخ الانضمام'), { target: { value: '2026-11-15' } });
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));

    // ترك مبلغ الإيداع الأول فارغًا والانتقال مباشرة للمراجعة
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));
    expect(screen.getByText('بدون إيداع أولي (يمكن إضافته لاحقًا)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'إضافة المساهم' }));
    expect(await screen.findByText('تمت إضافة المساهم')).toBeTruthy();
    expect(
      screen.getByText(/كريم المنصور صار في قائمة المساهمين\. يمكنك تسجيل أول إيداع لرأس ماله لاحقًا/),
    ).toBeTruthy();
  });

  it('تمنع تكرار رقم هاتف مساهم مسجّل مسبقًا وتعرض رابطًا لملفه', async () => {
    renderWizard();

    fireEvent.change(screen.getByLabelText('الاسم الكامل'), { target: { value: 'تجربة تكرار' } });
    // رقم رنا الحسن المسجّل مسبقًا
    fireEvent.change(screen.getByLabelText('رقم الهاتف'), { target: { value: '944 100 246' } });
    fireEvent.change(screen.getByLabelText('تاريخ الانضمام'), { target: { value: '2026-11-12' } });
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));

    await waitFor(() => {
      expect(screen.getByText(/هذا الرقم مسجّل لمساهم آخر/)).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: /عرض ملفه \(رنا الحسن\)/ })).toBeTruthy();
  });

  it('تمنع الدخول للأدمن الذي لا يملك صلاحية إضافة مساهم', () => {
    renderWizard([PERM.shareholdersView]);
    expect(screen.getByText('ليس لديك صلاحية إضافة مساهم')).toBeTruthy();
  });
});
