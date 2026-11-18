import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, TextField } from '@/design-system';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';

const schema = z.object({
  email: z.string().min(1, 'أدخل البريد الإلكتروني').email('البريد الإلكتروني غير صالح'),
  password: z.string().min(1, 'أدخل كلمة المرور'),
});

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { token, role, login } = useAuthStore();
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (token && role === 'admin') return <Navigate to={PATHS.admin.home} replace />;

  // TODO(F5): استدعاء POST /admin/auth/login. الدخول التجريبي يعمل مع VITE_USE_MOCKS=true فقط
  async function onSubmit(values) {
    if (!env.useMocks) return;
    login({
      token: 'mock-admin-token',
      role: 'admin',
      user: { name: values.email.split('@')[0], roleLabel: 'مدير' },
      permissions: ['shareholders.view', 'requests.view', 'audit.view'],
    });
    navigate(PATHS.admin.home, { replace: true });
  }

  return (
    <main className="grid min-h-full place-items-center bg-bg p-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full max-w-[400px] flex-col gap-4 rounded-[12px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <h1 className="m-0 text-[24px] leading-8 font-semibold text-heading">ريملينك: لوحة التحكم</h1>
        <Controller name="email" control={control} render={({ field, fieldState }) => (
          <TextField id="email" label="البريد الإلكتروني" type="email" dir="ltr" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Controller name="password" control={control} render={({ field, fieldState }) => (
          <TextField id="password" label="كلمة المرور" type="password" dir="ltr" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )} />
        <Button type="submit" loading={isSubmitting}>دخول</Button>
      </form>
    </main>
  );
}
