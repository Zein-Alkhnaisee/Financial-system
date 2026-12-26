import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminLoginPage } from './AdminLoginPage.tsx';
import { AdminForgotPasswordPage } from './AdminForgotPasswordPage.tsx';
import { AdminResetPasswordPage } from './AdminResetPasswordPage.tsx';
import { AdminAcceptInvitePage } from './AdminAcceptInvitePage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderAt(url: string, page: React.ReactElement) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[url]}>{page}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('استعادة كلمة مرور الأدمن', () => {
  it('بعد الإرسال تظهر شاشة التأكيد بالبريد المدخل', async () => {
    renderAt('/admin/forgot-password', <AdminForgotPasswordPage />);
    type('البريد الإلكتروني', 'samer@reemlink.test');
    fireEvent.click(screen.getByRole('button', { name: 'إرسال رابط الاستعادة' }));
    expect(await screen.findByRole('heading', { name: 'تم إرسال رابط الاستعادة' })).toBeInTheDocument();
    expect(screen.getByText('samer@reemlink.test')).toBeInTheDocument();
  });

  it('الرابط المنتهي يعرض شاشة «غير صالح» مع طلب رابط جديد', async () => {
    renderAt('/admin/reset-password?token=expired', <AdminResetPasswordPage />);
    expect(await screen.findByRole('heading', { name: 'رابط الاستعادة غير صالح' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'طلب رابط استعادة جديد' })).toBeInTheDocument();
  });

  it('أول دخول: تغيير الكلمة المؤقتة ثم ربط التطبيق ثم رموز الاسترداد', async () => {
    renderAt('/admin/login', <AdminLoginPage />);
    type('البريد الإلكتروني', 'temp@reemlink.test');
    type('كلمة المرور', 'Temp#2026');
    fireEvent.click(screen.getByRole('button', { name: 'دخول' }));

    await screen.findByRole('heading', { name: 'تغيير كلمة المرور المؤقتة' });
    type('كلمة المرور الحالية (المؤقتة)', 'Temp#2026');
    type('كلمة المرور الجديدة', 'Samer@Reem2026!');
    type('تأكيد كلمة المرور الجديدة', 'Samer@Reem2026!');
    fireEvent.click(screen.getByRole('button', { name: 'حفظ والمتابعة إلى الأمان' }));

    await screen.findByRole('heading', { name: 'إعداد التحقق بخطوتين (2FA)' });
    fireEvent.change(await screen.findByLabelText('أدخل الرمز المكوّن من 6 أرقام الظاهر في التطبيق'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'تفعيل التحقق وعرض رموز الاسترداد' }));
    expect(await screen.findByRole('heading', { name: 'رموز الاسترداد الاحتياطية' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إتمام التفعيل والدخول إلى لوحة الإدارة' })).toBeDisabled();
  });

  it('ترفض كلمة مرور ضعيفة، وتعرض شاشة النجاح للمستوفية', async () => {
    renderAt('/admin/reset-password?token=abc', <AdminResetPasswordPage />);
    await screen.findByLabelText('كلمة المرور الجديدة');
    const save = () => fireEvent.click(screen.getByRole('button', { name: 'حفظ كلمة المرور الجديدة' }));

    type('كلمة المرور الجديدة', 'abcdefg1');
    type('تأكيد كلمة المرور الجديدة', 'abcdefg1');
    save();
    expect(await screen.findByText('كلمة المرور لا تستوفي كل الشروط')).toBeInTheDocument();

    type('كلمة المرور الجديدة', 'Reemlink@2026!');
    type('تأكيد كلمة المرور الجديدة', 'Reemlink@2026!');
    expect(screen.getByText('قوية جدًا')).toBeInTheDocument();
    save();
    expect(await screen.findByRole('heading', { name: 'تم تحديث كلمة المرور بنجاح' })).toBeInTheDocument();
  });
});

describe('قبول دعوة الأدمن (05.04)', () => {
  it.each([
    ['expired', 'انتهت صلاحية الدعوة'],
    ['used', 'الدعوة مستخدمة'],
    ['cancelled', 'الدعوة ملغاة أو غير صالحة'],
  ])('رابط الدعوة (%s) يعرض رسالته', async (token, title) => {
    renderAt(`/admin/accept-invite?token=${token}`, <AdminAcceptInvitePage />);
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('يعرض بريد المدعو والدور، ويتحقق من كلمة المرور والتطابق', async () => {
    renderAt('/admin/accept-invite?token=abc', <AdminAcceptInvitePage />);
    expect(await screen.findByText('omar.haddad@reemlink.com')).toBeInTheDocument();
    expect(screen.getByText(/أدمن مالي/)).toBeInTheDocument();
    expect((screen.getByLabelText('الاسم الكامل') as HTMLInputElement).value).toBe('عمر حداد');

    type('كلمة المرور (8+ أحرف، حرف ورقم)', 'abc');
    type('تأكيد كلمة المرور', 'abd');
    fireEvent.click(screen.getByRole('button', { name: 'تفعيل الحساب والمتابعة' }));
    expect(await screen.findByText('كلمتا المرور غير متطابقتين')).toBeInTheDocument();
  });
});
