import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { useSeenStore } from '@/store/seenStore';
import { resetAdminRequestsMockState } from '../services/adminRequestsApi.ts';
import { AdminRequestsPage } from './AdminRequestsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderRequests(email = 'super-a@reemlink.test', path = '/admin/requests') {
  const session = mockAdminSession(email);
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: session.permissions,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<p>admin-home</p>} />
            <Route path="requests" element={<AdminRequestsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('شاشة الطلبات للأدمن (/admin/requests — F19)', () => {
  beforeEach(() => {
    resetAdminRequestsMockState();
    useSeenStore.getState().reset();
    useAuthStore.getState().logout();
  });

  it('تمنع الوصول من دون صلاحية requests.process ولا تُظهر عنصر الطلبات في القائمة الجانبية', () => {
    renderRequests('limited@reemlink.test');
    expect(screen.getByText('ليس لديك صلاحية معالجة الطلبات')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /الطلبات/ })).toBeNull();
  });

  it('تعرض الشارة الجانبية عدد الطلبات غير المقروءة قبل الزيارة وتخفيها فور فتح صفحة الطلبات', async () => {
    renderRequests('super-a@reemlink.test', '/admin/home');

    // قبل زيارة صفحة الطلبات: تظهر الشارة بعدد الطلبات غير المقروءة (3)
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /الطلبات/ })[0]).toHaveTextContent('4');
    });

    // عند فتح صفحة الطلبات: تُعلَّم كمقروءة وتختفي الشارة تمامًا (لا يظهر رقم)
    fireEvent.click(screen.getAllByRole('link', { name: /الطلبات/ })[0]);
    expect(await screen.findByText('REQ-412')).toBeInTheDocument();
    expect(screen.getByText('REQ-411')).toBeInTheDocument();
    expect(screen.getByText('REQ-410')).toBeInTheDocument();
    expect(screen.getByText('REQ-398')).toBeInTheDocument();
    expect(screen.getByText('REQ-405')).toBeInTheDocument();
    expect(screen.getByText('REQ-401')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /الطلبات/ })[0].textContent?.trim()).toBe('الطلبات');
    });

    // التبديل إلى تبويب سحب رأس مال
    fireEvent.click(screen.getByRole('tab', { name: /سحب رأس مال/ }));
    expect(screen.getByText('REQ-410')).toBeInTheDocument();
    expect(screen.getByText('REQ-398')).toBeInTheDocument();
    expect(screen.getByText('REQ-401')).toBeInTheDocument();
    expect(screen.queryByText('REQ-412')).toBeNull();
    expect(screen.getByText(/متبقٍ 18 يومًا · 2026-12-10/)).toBeInTheDocument();
  });

  it('الموافقة على إعادة الاستثمار تعرض رأس المال قبل وبعد وتحدّث بطاقة بانتظار المراجعة فورًا', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-411')).toBeInTheDocument();

    const row = screen.getByText('REQ-411').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'موافقة' }));

    const dialog = screen.getByRole('alertdialog', { name: 'الموافقة على إعادة استثمار لـ سامر خليل؟' });
    expect(within(dialog).getByText(/45,000\.00 ← 46,500\.00/)).toBeInTheDocument();
    expect(within(dialog).getByText('يُنقل من الربح إلى رأس المال')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'موافقة' }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.queryByText('REQ-411')).toBeNull();
    });

    // بعد الموافقة على أحد الطلبات الأربعة يبقى 3 فقط في بطاقة بانتظار المراجعة
    await waitFor(() => {
      const pendingLabel = screen.getAllByText('بانتظار المراجعة')[0];
      const card = pendingLabel.closest('div');
      expect(card).toHaveTextContent('3');
    });
  });

  it('الموافقة على سحب رأس مال تعرض مهلة 30 يومًا والمبلغ المطلوب وتاريخ الاستحقاق', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-410')).toBeInTheDocument();

    const row = screen.getByText('REQ-410').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'موافقة' }));

    const dialog = screen.getByRole('alertdialog', { name: 'الموافقة على سحب رأس مال لـ نور قاسم؟' });
    expect(within(dialog).getByText(/تبدأ مهلة 30 يومًا من اليوم/)).toBeInTheDocument();
    expect(within(dialog).getByText(/2026-12-22/)).toBeInTheDocument();
    expect(within(dialog).getByText('المبلغ المطلوب')).toBeInTheDocument();
    expect(within(dialog).getByText(/20\.00/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'موافقة' }));

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
  });

  it('الرفض يمنع الإرسال بلا سبب، ثم يرفض عند إدخال السبب', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-412')).toBeInTheDocument();

    const row = screen.getByText('REQ-412').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'رفض' }));

    const dialog = screen.getByRole('dialog', { name: 'رفض طلب سحب ربح لـ رنا الحسن؟' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'رفض الطلب' }));
    expect(within(dialog).getByText('أدخل سبب الرفض أولًا.')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/سبب الرفض/), {
      target: { value: 'يرجى تحديث بيانات الحساب البنكي أولًا.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'رفض الطلب' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.queryByText('REQ-412')).toBeNull();
    });
  });

  it('تأكيد التسليم يمنع الإرسال بلا رقم مرجعي، ثم يؤكّد التسليم ويغلق الطلب', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-398')).toBeInTheDocument();

    const row = screen.getByText('REQ-398').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'تأكيد التسليم' }));

    const dialog = screen.getByRole('dialog', { name: 'تأكيد تسليم سحب رأس مال لـ هبة النجار' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'تأكيد التسليم' }));
    expect(within(dialog).getByText('الرقم المرجعي إلزامي لتوثيق التسليم.')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/الرقم المرجعي/), {
      target: { value: 'REC-2026-0091' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'تأكيد التسليم' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.queryByText('REQ-398')).toBeNull();
    });
  });

  it('تقصير المهلة يمنع الإرسال بلا سبب، واختيار تاريخ اليوم ينقل الطلب إلى «جاهز للتسليم»', async () => {
    renderRequests();
    expect(await screen.findByText('REQ-401')).toBeInTheDocument();

    const row = screen.getByText('REQ-401').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'تقصير المهلة' }));

    const dialog = screen.getByRole('dialog', { name: 'تقصير مهلة سحب رأس مال لينا يوسف' });
    expect(within(dialog).getByText(/2026-12-10/)).toBeInTheDocument();
    expect(within(dialog).getByText(/متبقٍ 18 يومًا/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'حفظ التاريخ الجديد' }));
    expect(within(dialog).getByText('أدخل سبب تقصير المهلة.')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/^السبب/), {
      target: { value: 'توفر السيولة وموافقة الإدارة على التسليم المبكر' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'حفظ التاريخ الجديد' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    await waitFor(() => {
      const updatedRow = screen.getByText('REQ-401').closest('tr')!;
      expect(within(updatedRow).getByRole('button', { name: 'تأكيد التسليم' })).toBeInTheDocument();
    });
  });

  it('معاينة الحالة الفارغة (?preview=empty) تعرض بطاقة «لا طلبات بانتظارك» فقط', async () => {
    renderRequests('super-a@reemlink.test', '/admin/requests?preview=empty');
    expect(await screen.findByText('لا طلبات بانتظارك')).toBeInTheDocument();
    expect(
      screen.getByText(/تصل هنا طلبات المساهمين من التطبيق: سحب ربح، وإعادة استثمار، وسحب رأس مال/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
