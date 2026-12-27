import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { TextField } from '@/ui';
import { isApiError } from '@/api';
import { PATHS, platformCompanyRequestPath } from '@/configs/paths';
import { BankCard, PlatformAlert, PlatformButton, PlatformPage, Tile, platformInput } from '@/features/platform';
import { createCompanySchema } from '../schemas/companySchemas.ts';
import { createCompany } from '../services/provisioningApi.ts';
import type { CreateCompanyInput } from '../types/companies.types.ts';

interface FieldConfig { name: keyof CreateCompanyInput; label: string; hint?: string; placeholder: string; ltr?: boolean; type?: string }

const COMPANY_FIELDS: FieldConfig[] = [
  { name: 'name', label: 'اسم الشركة *', placeholder: 'أدخل اسم الشركة' },
  { name: 'slug', label: 'المعرف الفريد للشركة *', placeholder: 'company-name', hint: 'أحرف إنجليزية صغيرة وأرقام وشرطة، ويبدأ بحرف.', ltr: true },
];
const ADMIN_FIELDS: FieldConfig[] = [
  { name: 'superAdminName', label: 'الاسم الكامل *', placeholder: 'أدخل الاسم الكامل' },
  { name: 'superAdminEmail', label: 'البريد الإلكتروني *', placeholder: 'admin@company.com', hint: 'تصل إليه دعوة التفعيل. يجب ألا يكون مستخدمًا في أي حساب إداري.', ltr: true, type: 'email' },
];

/** أسماء الحقول في الخادم ← أسماؤها في النموذج */
const SERVER_FIELDS = { name: 'name', slug: 'slug', admin_name: 'superAdminName', admin_email: 'superAdminEmail' } as const;

/** أخطاء الخادم التي تخص حقلًا بعينه */
function serverFieldErrors(error: unknown): Array<[keyof CreateCompanyInput, string]> {
  if (!isApiError(error)) return [];
  if (error.code.startsWith('TENANT_SLUG_')) return [['slug', error.message]];
  if (error.code === 'EMAIL_TAKEN') return [['superAdminEmail', error.message]];
  return Object.entries(SERVER_FIELDS).flatMap(([key, field]) => (error.errors?.[key]?.[0] ? [[field, error.errors[key][0]] as [keyof CreateCompanyInput, string]] : []));
}

/** PA09: يرسل طلب الإنشاء، ثم تتابعه CompanyRequestPage */
export function CreateCompanyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { control, handleSubmit, setError } = useForm<CreateCompanyInput>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: { name: '', slug: '', superAdminName: '', superAdminEmail: '' },
  });
  const create = useMutation({
    mutationFn: createCompany,
    onSuccess: (request) => {
      queryClient.setQueryData(['platform', 'request', request.id], request);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'requests'] });
      navigate(platformCompanyRequestPath(request.id), { replace: true, state: { fresh: true } });
    },
    onError: (error) => serverFieldErrors(error).forEach(([field, message]) => setError(field, { message })),
  });
  const toList = () => navigate(PATHS.admin.companies);
  const generalError = create.isError && serverFieldErrors(create.error).length === 0;

  const typed = useWatch({ control });

  const section = (title: string, text: string, list: FieldConfig[]) => (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="p-0 text-lg leading-[1.55] font-bold text-heading">{title}</legend>
      <p className="m-0 mb-5 text-sm/6 text-text-muted">{text}</p>
      <div className="grid items-start gap-5 min-[1280px]:grid-cols-2">
        {list.map((f) => (
          <Controller key={f.name} name={f.name} control={control} render={({ field, fieldState }) => (
            <TextField id={f.name} name={f.name} label={f.label} hint={f.hint} placeholder={f.placeholder} type={f.type} dir={f.ltr ? 'ltr' : undefined} autoComplete="off" inputClassName={platformInput(!!fieldState.error)} error={fieldState.error?.message} value={field.value} onChange={field.onChange} />
          )} />
        ))}
      </div>
    </fieldset>
  );

  return (
    <PlatformPage
      crumbs={[{ label: 'الشركات', href: `#${PATHS.admin.companies}` }, { label: 'إضافة شركة' }]}
      title="إضافة شركة جديدة"
      subtitle="أنشئ شركة مستقلة، وتُرسل دعوة التفعيل إلى السوبر أدمن الخاص بها."
      actions={<PlatformButton variant="secondary" onClick={toList}>العودة إلى الشركات</PlatformButton>}
      card={
        <BankCard
          title={typed.name?.trim() || 'اسم الشركة'}
          code={typed.slug?.trim() || 'company-name'}
          state={typed.name?.trim() && typed.slug?.trim() ? 'active' : 'blank'}
          footLabel="السوبر أدمن"
          foot={typed.superAdminName?.trim() || '—'}
        />
      }
      aside={<PlatformAlert tone="info" title="كيف يدخل السوبر أدمن؟">تصله دعوة على بريده صالحة 48 ساعة، ويضع كلمة مروره بنفسه. يملك جميع صلاحيات إدارة شركته تلقائيًا.</PlatformAlert>}
    >
      <Tile>
        <form onSubmit={handleSubmit((values) => create.mutate(values))} noValidate className="flex flex-col gap-7">
          {section('بيانات الشركة', 'الحقول المعلّمة بعلامة النجمة (*) إلزامية.', COMPANY_FIELDS)}
          <div className="border-t border-border" />
          {section('بيانات السوبر أدمن', 'المسؤول الأول عن الشركة. حسابه ضمن هذه الشركة فقط.', ADMIN_FIELDS)}
          {generalError && (
            <PlatformAlert title="تعذر إرسال الطلب">
              {isApiError(create.error) ? create.error.message : 'حدث خطأ غير متوقع.'} يمكنك إعادة الإرسال بأمان، فالبيانات نفسها لا تنشئ طلبًا ثانيًا.
            </PlatformAlert>
          )}
          <div className="flex flex-wrap gap-3 max-[479px]:[&>button]:flex-1">
            <PlatformButton type="submit" variant="primary" className="min-w-44" loading={create.isPending}>إنشاء الشركة</PlatformButton>
            <PlatformButton variant="secondary" onClick={toList}>إلغاء</PlatformButton>
          </div>
        </form>
      </Tile>
    </PlatformPage>
  );
}
