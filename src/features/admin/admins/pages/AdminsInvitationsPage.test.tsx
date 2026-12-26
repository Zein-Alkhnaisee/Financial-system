import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { resetAdminsMockState } from '../services/adminsApi.ts';
import { AdminDetailsPage } from './AdminDetailsPage.tsx';
import { AdminsInvitationsPage } from './AdminsInvitationsPage.tsx';
import { InviteAdminPage } from './InviteAdminPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderPage(email: string, search = '') {
  const s = mockAdminSession(email);
  useAuthStore.setState({ token: s.token, role: 'admin', user: s.user, permissions: s.permissions });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/security${search}`]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<p>admin-home</p>} />
            <Route path="security" element={<AdminsInvitationsPage />} />
            <Route path="security/invite" element={<InviteAdminPage />} />
            <Route path="security/admins/:adminId" element={<AdminDetailsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminsInvitationsPage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetAdminsMockState();
  });

  it('سوبر أدمن: يعرض قائمة الأدمن والدعوات مع شارة السوبر أدمن دون قائمة إجراءات له', async () => {
    renderPage('super-a@reemlink.test');

    expect(screen.getByRole('heading', { name: 'الأدمن والدعوات' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'دعوة أدمن' })).toBeInTheDocument();
    expect(await screen.findByText('super-a@reemlink.test')).toBeInTheDocument();

    expect(screen.getByRole('tab', { name: /الأدمن.*4/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /الدعوات.*1/ })).toBeInTheDocument();
    expect(screen.getByText('كل الصلاحيات')).toBeInTheDocument();
    expect(screen.getByText('رنا الحسن')).toBeInTheDocument();
    expect(screen.getByText('رامي عيسى')).toBeInTheDocument();
    expect(screen.getByText('ديما سليمان')).toBeInTheDocument();
    expect(screen.getByText('تسجيل إيداع رأس مال')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'إجراءات سامر خليل' })).toBeNull();
    expect(screen.getByRole('button', { name: 'إجراءات رنا الحسن' })).toBeInTheDocument();
  });

  it('أدمن عادي: يرى تنبيه أن الصفحة للسوبر أدمن فقط', () => {
    renderPage('limited@reemlink.test');
    expect(screen.getByText('هذه الصفحة للسوبر أدمن فقط')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'دعوة أدمن' })).toBeNull();
  });

  it('دعوة أدمن جديد: يتحقق من الحقول ثم يضيف الدعوة ويعرضها في تبويب الدعوات', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('super-a@reemlink.test');

    fireEvent.click(screen.getByRole('button', { name: 'دعوة أدمن' }));
    expect(await screen.findByRole('heading', { name: 'دعوة أدمن جديد وتحديد الصلاحيات' })).toBeInTheDocument();
    const form = screen.getByRole('form', { name: 'دعوة أدمن جديد وتحديد الصلاحيات' });
    const submit = () => fireEvent.click(within(form).getByRole('button', { name: 'إرسال الدعوة وحفظ الصلاحيات' }));

    submit();
    expect(within(form).getByText('أدخل الاسم الكامل (حرفان على الأقل).')).toBeInTheDocument();
    expect(within(form).getByText('اختر صلاحية واحدة على الأقل.')).toBeInTheDocument();

    fireEvent.change(within(form).getByLabelText('الاسم الكامل'), { target: { value: 'سارة المنصور' } });
    fireEvent.change(within(form).getByLabelText('البريد الإلكتروني'), { target: { value: 'sara@example.com' } });
    fireEvent.click(within(form).getByLabelText(/عرض المساهمين/));
    submit();

    const sent = await screen.findByRole('dialog', { name: 'أُرسلت الدعوة' });
    expect((within(sent).getByLabelText('رابط الدعوة') as HTMLInputElement).value).toMatch(/^https:\/\/app\.reemlink\.com\/invite\//);
    fireEvent.click(within(sent).getByRole('button', { name: 'تم' }));
    expect(screen.queryByRole('dialog', { name: 'أُرسلت الدعوة' })).toBeNull();

    expect(await screen.findByText('سارة المنصور')).toBeInTheDocument();
    expect(screen.getByText('sara@example.com')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /الدعوات.*2/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('تعديل صلاحيات وإيقاف حساب أدمن عادي', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('رامي عيسى');

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رامي عيسى' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'تعديل الصلاحيات' }));
    const editDialog = screen.getByRole('dialog', { name: 'تعديل صلاحيات رامي عيسى' });
    fireEvent.click(within(editDialog).getByLabelText(/توزيع الأرباح/));
    fireEvent.click(within(editDialog).getByRole('button', { name: 'حفظ الصلاحيات' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'تعديل صلاحيات رامي عيسى' })).toBeNull());
    const ramiRow = screen.getByText('رامي عيسى').closest('tr');
    expect(ramiRow).not.toBeNull();
    expect(within(ramiRow!).getByText('توزيع الأرباح')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إيقاف الحساب' }));
    const confirmDialog = screen.getByRole('alertdialog', { name: 'إيقاف حساب رنا الحسن؟' });
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'إيقاف الحساب' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    const ranaRow = screen.getByText('رنا الحسن').closest('tr');
    expect(within(ranaRow!).getByText('موقوف')).toBeInTheDocument();
  });

  it('دعوة أدمن: يرفض بريدًا له دعوة بانتظار القبول ويعرض الخطأ تحت الحقل', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('super-a@reemlink.test');

    fireEvent.click(screen.getByRole('button', { name: 'دعوة أدمن' }));
    const form = await screen.findByRole('form', { name: 'دعوة أدمن جديد وتحديد الصلاحيات' });
    await waitFor(() => expect(screen.queryByText('جارٍ التحميل')).toBeNull());
    fireEvent.change(within(form).getByLabelText('الاسم الكامل'), { target: { value: 'عمر حداد' } });
    fireEvent.change(within(form).getByLabelText('البريد الإلكتروني'), { target: { value: 'omar@example.com' } });
    fireEvent.click(within(form).getByLabelText(/عرض المساهمين/));
    fireEvent.click(within(form).getByRole('button', { name: 'إرسال الدعوة وحفظ الصلاحيات' }));

    expect(await within(form).findByText(/لهذا البريد دعوة بانتظار القبول/)).toBeInTheDocument();
    expect(within(form).getByLabelText('البريد الإلكتروني')).toHaveAttribute('aria-invalid', 'true');
  });

  it('صفحة التفاصيل: تفتح من القائمة وتعرض الهوية والأرقام والعمليات وسجل الحساب', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('rana@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'عرض التفاصيل' }));

    expect(await screen.findByRole('heading', { name: 'رنا الحسن', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('+963 933 766 210')).toBeInTheDocument();
    expect(screen.getByText('مساهمون أضافهم')).toBeInTheDocument();
    expect(screen.getByText('182,500.50')).toBeInTheDocument();
    expect(screen.getByText('عمر الشامي')).toBeInTheDocument();
    expect(screen.getByText(/آخر تعديل: 2026-08-14 11:20/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /سجل الحساب/ }));
    expect(screen.getByText('تغيير كلمة المرور')).toBeInTheDocument();
    expect(screen.getByText('Windows · 185.12.x.x')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'إيقاف الحساب' }));
    const confirm = screen.getByRole('alertdialog', { name: 'إيقاف حساب رنا الحسن؟' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'إيقاف الحساب' }));
    expect(await screen.findByText('تم إيقاف حساب رنا الحسن.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة تفعيل الحساب' })).toBeInTheDocument();
    expect(screen.getByText('هذا الحساب موقوف')).toBeInTheDocument();
    expect(screen.getByText(/أوقفه سامر خليل في/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'إعادة تعيين التحقق الثنائي' })).toBeNull();
  });

  it('النقر على سطر الأدمن يفتح صفحة تفاصيله، والنقر على ⋯ لا يفعل', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('rami@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رامي عيسى' }));
    expect(screen.queryByRole('heading', { name: 'رامي عيسى', level: 1 })).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByText('2026-11-10 09:12'));
    expect(await screen.findByRole('heading', { name: 'رامي عيسى', level: 1 })).toBeInTheDocument();
  });

  it('قائمة الأدمن: قفل «عرض المساهمين» عند اختيار ما يعتمد عليه، وإعادة تعيين التحقق الثنائي', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('rana@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'تعديل الصلاحيات' }));

    const edit = screen.getByRole('dialog', { name: 'تعديل صلاحيات رنا الحسن' });
    const view = within(edit).getByLabelText(/عرض المساهمين/);
    expect(view).toBeChecked();
    expect(view).toBeDisabled();
    expect(within(edit).getByText('مطلوبة لباقي صلاحيات المساهمين والإيداع.')).toBeInTheDocument();
    expect(within(edit).getByText('يُطبَّق التغيير فورًا')).toBeInTheDocument();
    fireEvent.click(within(edit).getByRole('button', { name: 'إلغاء' }));

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رامي عيسى' }));
    expect(screen.getByRole('menuitem', { name: 'إعادة تعيين التحقق الثنائي' })).toBeDisabled();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إعادة تعيين التحقق الثنائي' }));
    const reset = screen.getByRole('alertdialog', { name: 'إعادة تعيين التحقق الثنائي' });
    fireEvent.click(within(reset).getByRole('button', { name: 'إعادة التعيين' }));
    expect(await screen.findByText('تمت إعادة تعيين التحقق الثنائي لحساب رنا الحسن.')).toBeInTheDocument();
  });

  it('تبويب الدعوات: الحالات، وإلغاء دعوة بانتظار القبول يجعلها «ملغاة»', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('super-a@reemlink.test');

    fireEvent.click(screen.getByRole('tab', { name: /الدعوات/ }));
    expect(screen.getByText('لا يمكن تعديل صلاحيات دعوة بعد إرسالها. لتغييرها ألغِ الدعوة وأرسل دعوة جديدة.')).toBeInTheDocument();
    expect(screen.getByText('+963 944 662 100')).toBeInTheDocument();
    expect(screen.getByText('بانتظار القبول', { ignore: 'option, script, style' })).toBeInTheDocument();
    expect(screen.getByText('منتهية', { ignore: 'option, script, style' })).toBeInTheDocument();
    expect(screen.getByText('ملغاة', { ignore: 'option, script, style' })).toBeInTheDocument();

    // الدعوة المنتهية: إعادة الإرسال فقط
    fireEvent.click(screen.getByRole('button', { name: 'إجراءات دعوة هادي سالم' }));
    expect(screen.queryByRole('menuitem', { name: 'إلغاء الدعوة' })).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات دعوة عمر حداد' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إلغاء الدعوة' }));
    const confirm = screen.getByRole('alertdialog', { name: 'إلغاء الدعوة؟' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'إلغاء الدعوة' }));

    expect(await screen.findByText('تم إلغاء دعوة عمر حداد.')).toBeInTheDocument();
    expect(screen.getAllByText('ملغاة', { ignore: 'option, script, style' })).toHaveLength(2);
    expect(screen.getByRole('tab', { name: /الدعوات.*0/ })).toBeInTheDocument();
  });

  it('تبويب الدعوات: فلتر الحالة يعرض الدعوات المطابقة فقط', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('super-a@reemlink.test');
    fireEvent.click(screen.getByRole('tab', { name: /الدعوات/ }));
    const filter = document.getElementById('invitations-status') as HTMLSelectElement;
    const expired = [...filter.options].find((o) => o.text === 'منتهية');
    fireEvent.change(filter, { target: { value: expired?.value } });
    expect(screen.getByRole('button', { name: 'إجراءات دعوة هادي سالم' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'إجراءات دعوة عمر حداد' })).toBeNull();
  });

  it('تبويب الدعوات: إعادة الإرسال برابط جديد تعيد الدعوة المنتهية إلى «بانتظار القبول» وتعرض الرابط', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('super-a@reemlink.test');
    fireEvent.click(screen.getByRole('tab', { name: /الدعوات/ }));

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات دعوة هادي سالم' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إعادة إرسال برابط جديد' }));
    const confirm = screen.getByRole('dialog', { name: 'إرسال دعوة جديدة؟' });
    expect(within(confirm).getByText('عرض المساهمين')).toBeInTheDocument();
    fireEvent.click(within(confirm).getByRole('button', { name: 'إرسال دعوة جديدة' }));

    const sent = await screen.findByRole('dialog', { name: 'أُرسلت دعوة جديدة' });
    expect(within(sent).getByText('الرابط السابق توقف عن العمل.')).toBeInTheDocument();
    fireEvent.click(within(sent).getByRole('button', { name: 'تم' }));
    expect(screen.getAllByText('بانتظار القبول', { ignore: 'option, script, style' })).toHaveLength(2);
  });

  it('إعادة تعيين التحقق الثنائي لأدمن: حوار يشرح الآثار ثم تأكيد، ولا يظهر الإجراء للسوبر أدمن', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('رنا الحسن');

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إعادة تعيين التحقق الثنائي' }));
    const dialog = screen.getByRole('alertdialog', { name: 'إعادة تعيين التحقق الثنائي' });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(3);

    fireEvent.click(within(dialog).getByRole('button', { name: 'إلغاء' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'إعادة تعيين التحقق الثنائي' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'إعادة التعيين' }));
    expect(await screen.findByText('تمت إعادة تعيين التحقق الثنائي لحساب رنا الحسن.')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    expect(screen.queryByRole('button', { name: 'إجراءات سامر خليل' })).toBeNull();
  });

  it('حالة التحميل (?preview=loading): يعرض هيكل تحميل الأدمن داخل البطاقة مع بقاء التبويبات', () => {
    renderPage('super-a@reemlink.test', '?preview=loading');
    expect(screen.getByRole('status', { name: 'جارٍ تحميل قائمة الأدمن' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('tab', { name: /الأدمن/ })).toBeInTheDocument();
  });

  it('حالة الخطأ (?preview=error): يعرض رسالة تعذّر تحميل قائمة الأدمن وزر إعادة المحاولة', async () => {
    renderPage('super-a@reemlink.test', '?preview=error');
    expect(await screen.findByText('تعذّر تحميل قائمة الأدمن')).toBeInTheDocument();
    expect(screen.getByText('تحقّق من اتصال الإنترنت ثم أعد المحاولة.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument();
  });

  it('صفحة التفاصيل: تعرض الجلسات النشطة ويمكن إنهاء جلسة بعد التأكيد', async () => {
    renderPage('super-a@reemlink.test');
    await screen.findByText('rana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'إجراءات رنا الحسن' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'عرض التفاصيل' }));

    expect(await screen.findByText('الجلسات النشطة للأدمن')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /إنهاء الجلسة REEMLINK Desktop/ }));
    const dialog = screen.getByRole('alertdialog', { name: 'إنهاء هذه الجلسة؟' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'إنهاء الجلسة' }));
    expect(await screen.findByText('لا توجد جلسات مفتوحة حاليًا.')).toBeInTheDocument();
  });
});
