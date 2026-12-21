import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { resetAdminRequestsMockState } from '../services/adminRequestsApi.ts';
import { RequestDetailsPage } from './RequestDetailsPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderDetails(id: string) {
  const session = mockAdminSession('super-a@reemlink.test');
  useAuthStore.setState({
    token: session.token,
    role: 'admin',
    user: session.user,
    permissions: session.permissions,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/requests/${id}`]}>
        <Routes>
          <Route path="/admin/requests/:requestId" element={<RequestDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('تفاصيل الطلب (04.01 و04.02)', () => {
  beforeEach(() => {
    resetAdminRequestsMockState();
  });

  it('سحب ربح: يعرض المتاح بعد الحجز ولا يرفض بلا سبب', async () => {
    renderDetails('adm-req-412');
    expect(await screen.findByText('الخط الزمني للطلب')).toBeInTheDocument();
    expect(screen.getByText('650.20')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'رفض الطلب' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'رفض الطلب' }));
    expect(within(dialog).getByText('أدخل سبب الرفض أولًا.')).toBeInTheDocument();
  });

  it('سحب رأس مال في المهلة: التسليم معطّل، وتقليص المدة لليوم يفعّله', async () => {
    renderDetails('adm-req-401');
    expect(await screen.findByRole('button', { name: /غير متاح قبل الاستحقاق/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'تقليص مدة الإشعار' }));
    fireEvent.click(screen.getByRole('button', { name: 'حفظ التاريخ الجديد' }));
    expect(screen.getByText('أدخل سبب تقصير المهلة.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^السبب/), { target: { value: 'ظرف طارئ' } });
    fireEvent.click(screen.getByRole('button', { name: 'حفظ التاريخ الجديد' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'تأكيد التسليم' })).toBeEnabled();
    });
  });

  it('إعادة استثمار (04.03): بطاقة التحويل الداخلي وزر الموافقة', async () => {
    renderDetails('adm-req-411');
    expect(await screen.findByText(/من رصيد الأرباح إلى رأس المال/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'موافقة وإتمام التحويل الداخلي' })).toBeInTheDocument();
    expect(screen.queryByText('الخط الزمني للطلب')).toBeNull();
  });

  it('زيادة رأس مال (04.04): نموذج الاستلام داخل الصفحة مع تنبيه الفرق ثم الإضافة للرصيد', async () => {
    renderDetails('adm-req-402');
    const amount = await screen.findByLabelText(/المبلغ المستلم فعليًا/);

    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الاستلام وإضافة الرصيد' }));
    expect(screen.getByText('الرقم المرجعي إلزامي لتوثيق التسليم.')).toBeInTheDocument();

    fireEvent.change(amount, { target: { value: '9850.00' } });
    expect(screen.getByRole('status')).toHaveTextContent('أقل من المطلوب بمقدار 150.00');

    fireEvent.change(screen.getByLabelText(/مرجع الحوالة/), { target: { value: 'WIRE-774120' } });
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الاستلام وإضافة الرصيد' }));
    expect(await screen.findByText(/تم استلام 9850.00 USD/)).toBeInTheDocument();
  });
});
