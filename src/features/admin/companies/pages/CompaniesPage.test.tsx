import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformLayout } from '@/layouts/PlatformLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import { useAuthStore } from '@/store/authStore';
import { resetCompaniesMock } from '../services/companiesApi.ts';
import { createCompany, resetProvisioningMock } from '../services/provisioningApi.ts';
import { AccessRecoveryPage } from './AccessRecoveryPage.tsx';
import { CompaniesPage } from './CompaniesPage.tsx';
import { CompanyDetailsPage } from './CompanyDetailsPage.tsx';
import { CompanyRequestPage } from './CompanyRequestPage.tsx';
import { CompanyRequestsPage } from './CompanyRequestsPage.tsx';
import { CreateCompanyPage } from './CreateCompanyPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderApp(path: string, email = 'platform@reemlink.test') {
  const session = mockAdminSession(email);
  useAuthStore.setState({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/go" element={<Link to="/admin/companies/requests/1" state={{ fresh: true }}>go</Link>} />
          <Route element={<PlatformLayout />}>
            <Route path="/admin/companies" element={<CompaniesPage />} />
            <Route path="/admin/companies/new" element={<CreateCompanyPage />} />
            <Route path="/admin/companies/requests" element={<CompanyRequestsPage />} />
            <Route path="/admin/companies/requests/:requestId" element={<CompanyRequestPage />} />
            <Route path="/admin/companies/:companyId" element={<CompanyDetailsPage />} />
            <Route path="/admin/companies/:companyId/recovery" element={<AccessRecoveryPage />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<div>company-home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('شركات مدير المنصة', () => {
  beforeEach(() => {
    resetCompaniesMock();
    resetProvisioningMock();
  });

  it('تعرض الأعداد وتصفّي بالبحث والحالة، ويُعاد مدير المنصة إليها من لوحة الشركة', async () => {
    renderApp('/admin/home');
    expect((await screen.findByRole('navigation', { name: 'الصفحات' })).textContent).toContain('1–10 من 64');
    expect(within(screen.getByLabelText('حالة الشركات')).getByText('60')).toBeTruthy();
    expect(screen.getByRole('img', { name: /^نمو عدد الشركات من 9 قبل يناير 2026 إلى 64 / })).toBeTruthy();
    fill('البحث في الشركات', 'الأفق');
    fireEvent.click(screen.getByRole('button', { name: 'موقوفة' }));
    expect(screen.getByRole('navigation', { name: 'الصفحات' }).textContent).toContain('1–1 من 1');
    expect(screen.queryByText('شركة الأمان')).toBeNull();
    // تفتح الشركة من صفها ببيانات القائمة فورًا، ثم يصل سجل حالتها
    fireEvent.click(screen.getByRole('button', { name: 'عرض تفاصيل شركة الأفق' }));
    expect(screen.getByRole('heading', { level: 1, name: 'شركة الأفق' })).toBeTruthy();
    expect(screen.queryByText('لم تُوقف هذه الشركة من قبل.')).toBeNull();
    expect(await screen.findByText('طلب رسمي من ممثل الشركة المخول.')).toBeTruthy();
  });

  it('لا تفتح لأدمن الشركة', () => {
    renderApp('/admin/companies', 'admin-a@reemlink.test');
    expect(screen.getByText('company-home')).toBeTruthy();
  });

  const input = { name: 'شركة الروضة', slug: 'al-rawda', superAdminName: 'أحمد حسن', superAdminEmail: 'admin@al-rawda.example' };
  const fillForm = (slug: string, email: string) => {
    fill('اسم الشركة *', input.name);
    fill('المعرف الفريد للشركة *', slug);
    fill('الاسم الكامل *', input.superAdminName);
    fill('البريد الإلكتروني *', email);
    fireEvent.click(screen.getByRole('button', { name: 'إنشاء الشركة' }));
  };

  it('تكرار الطلب نفسه لا ينشئ طلبًا ثانيًا، والمعرف المستخدم مرفوض', async () => {
    const first = await createCompany(input);
    expect((await createCompany(input)).id).toBe(first.id);
    await expect(createCompany({ ...input, name: 'اسم آخر' })).rejects.toMatchObject({ code: 'TENANT_SLUG_TAKEN' });
  });

  it('تعرض خطأ المعرف على حقله، ثم تتابع الطلب حتى إرسال الدعوة', async () => {
    renderApp('/admin/companies/new');
    fillForm('al-aman', input.superAdminEmail);
    expect(await screen.findByText('معرّف الشركة مستخدم')).toBeTruthy();
    fillForm('al-rawda', input.superAdminEmail);
    expect(await screen.findByText('جارٍ تهيئة الشركة')).toBeTruthy();
    expect(await screen.findByText('تم إنشاء الشركة وإصدار الدعوة', {}, { timeout: 6000 })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'عرض تفاصيل الشركة' }));
    // السوبر أدمن لم يقبل بعد: يمكن استبدال بريد الدعوة
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: 'استبدال البريد الإلكتروني' }).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'استبدال البريد الإلكتروني' }));
    fill('البريد الإلكتروني الجديد *', 'new.super@example.test');
    fireEvent.click(screen.getByRole('button', { name: 'استبدال وإرسال الدعوة' }));
    expect(await screen.findByText('أُرسلت دعوة السوبر أدمن')).toBeTruthy();
  }, 15000);

  it('طلب أنهاه الخادم قبل فتح الصفحة: تظهر مراحله بالتتابع بعد الإنشاء فقط', async () => {
    renderApp('/go');
    fireEvent.click(screen.getByRole('link', { name: 'go' }));
    expect(await screen.findByText('تم استلام الطلب')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'إلغاء الطلب' })).toBeNull();
    expect(await screen.findByText('جارٍ تهيئة الشركة', {}, { timeout: 2500 })).toBeTruthy();
    expect(await screen.findByText('جارٍ إصدار دعوة السوبر أدمن', {}, { timeout: 2500 })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'عرض تفاصيل الشركة' }, { timeout: 2500 })).toBeTruthy();
  }, 12000);

  it('فتح طلب مكتمل من رابطه يعرض نتيجته مباشرة', async () => {
    renderApp('/admin/companies/requests/1');
    expect(await screen.findByText('تم إنشاء الشركة وإصدار الدعوة')).toBeTruthy();
    expect(screen.queryByText('تم استلام الطلب')).toBeNull();
  });

  it('PA10: طلب فاشل يُعاد من نافذة، ثم يُلغى طلب آخر بسبب إلزامي', async () => {
    renderApp('/admin/companies/requests');
    fireEvent.click(await screen.findByRole('button', { name: 'تفاصيل طلب شركة الضفاف' }));
    expect(await screen.findByText('لم تنجح تهيئة الشركة')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'إلغاء الطلب' }));
    const confirm = screen.getByRole('button', { name: 'تأكيد الإلغاء' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'العودة' }));

    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    fill('البريد الإلكتروني للسوبر أدمن (اختياري)', 'fail@al-difaf.example');
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'إعادة المحاولة' }));
    // تعذرت الدعوة بعد إنشاء الشركة: لا إلغاء، بل إعادة محاولة الدعوة
    expect(await screen.findByText('الشركة منشأة، وتعذر إصدار الدعوة', {}, { timeout: 6000 })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'إلغاء الطلب' })).toBeNull();
    expect(screen.getByRole('button', { name: 'إعادة محاولة الدعوة' })).toBeTruthy();
  }, 15000);

  it('PA10-H: إلغاء طلب بسبب موثق', async () => {
    renderApp('/admin/companies/requests/3');
    fireEvent.click(await screen.findByRole('button', { name: 'إلغاء الطلب' }));
    fill('سبب الإلغاء *', 'طلب رسمي');
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الإلغاء' }));
    expect(await screen.findByText('سبب الإلغاء: طلب رسمي')).toBeTruthy();
  });

  it('مسار الصفحة أعلى الشاشة ينقل إلى الصفحات الأعلى', async () => {
    renderApp('/admin/companies/cmp-7/recovery');
    await screen.findByRole('link', { name: 'شركة الرواد' });
    const crumbs = within(screen.getByRole('navigation', { name: 'مسار الصفحة' }));
    expect(crumbs.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/admin/companies', '/admin/companies', '/admin/companies/cmp-7']);
    expect(crumbs.getByText('الاستعادة').getAttribute('aria-current')).toBe('page');
  });

  it('PA11: تعيد إرسال الدعوة، وتستبدل بريدها، وترفض بريدًا مستخدمًا', async () => {
    renderApp('/admin/companies/cmp-7');
    expect(await screen.findByText('admin@al-rowad.example')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'إعادة إرسال الدعوة' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'إعادة إرسال الدعوة' }));
    expect(await screen.findByText('أُرسلت دعوة السوبر أدمن')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'استبدال البريد الإلكتروني' }));
    fill('البريد الإلكتروني الجديد *', 'super@al-noor.example');
    fireEvent.click(screen.getByRole('button', { name: 'استبدال وإرسال الدعوة' }));
    expect(await screen.findByText('البريد الإلكتروني مستخدم في حساب إداري. اختر بريدًا آخر.')).toBeTruthy();
    fill('البريد الإلكتروني الجديد *', 'admin.new@al-rowad.example');
    fireEvent.click(screen.getByRole('button', { name: 'استبدال وإرسال الدعوة' }));
    expect((await screen.findAllByText('admin.new@al-rowad.example')).length).toBe(2);
    expect(screen.queryByText('admin@al-rowad.example')).toBeNull();
  });

  it('لا توقف الشركة دون سبب، ثم توقفها وتعيد تفعيلها', async () => {
    renderApp('/admin/companies/cmp-1');
    fireEvent.click(await screen.findByRole('button', { name: 'إيقاف الشركة' }));
    const confirm = screen.getByRole('button', { name: 'تأكيد إيقاف الشركة' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.blur(screen.getByLabelText('سبب الإيقاف *'));
    expect(screen.getByText('يرجى إدخال سبب واضح (من 3 إلى 500 حرف).')).toBeTruthy();
    fill('سبب الإيقاف *', 'طلب رسمي');
    fireEvent.click(confirm);
    expect(await screen.findByText('تم إيقاف الشركة بنجاح')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'إعادة تفعيل الشركة' }));
    fill('سبب إعادة التفعيل *', 'تم التحقق');
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد إعادة التفعيل' }));
    expect(await screen.findByText('تمت إعادة تفعيل الشركة بنجاح')).toBeTruthy();
  });

  it('استعادة السوبر أدمن: تشترط الإقرار والبريد والسبب، وترفض بريدًا مستخدمًا، ثم تنقل الحساب', async () => {
    renderApp('/admin/companies/cmp-1/recovery');
    const next = (await screen.findByRole('button', { name: 'متابعة الاستعادة' })) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(next);
    expect(await screen.findByText('أدخل البريد الإلكتروني')).toBeTruthy();
    fill('البريد الإلكتروني الجديد للسوبر أدمن *', 'admin@al-rowad.example');
    fill('سبب الاستعادة وكيف تم التحقق *', 'مكالمة موثقة مع ممثل الشركة');
    fireEvent.click(next);
    fireEvent.click(await screen.findByRole('button', { name: 'تأكيد نقل الحساب' }));
    expect(await screen.findByText('البريد الإلكتروني مستخدم في حساب إداري. اختر بريدًا آخر.')).toBeTruthy();
    fill('البريد الإلكتروني الجديد للسوبر أدمن *', 'new.owner@al-aman.example');
    fireEvent.click(screen.getByRole('button', { name: 'متابعة الاستعادة' }));
    fireEvent.click(await screen.findByRole('button', { name: 'تأكيد نقل الحساب' }));
    expect(await screen.findByText('تم نقل حساب السوبر أدمن')).toBeTruthy();
    expect(screen.getAllByText('new.owner@al-aman.example').length).toBeGreaterThan(0);
  });

  it('لا استعادة لشركة موقوفة', async () => {
    renderApp('/admin/companies/cmp-3/recovery');
    expect(await screen.findByText('الاستعادة غير متاحة الآن')).toBeTruthy();
  });
});
