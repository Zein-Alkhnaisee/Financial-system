import { useState } from 'react';
import { useHeaderMeta } from '@/layouts/DashboardLayout';
import { PATHS } from '@/configs/paths';
import { Alert, Button, ConfirmDialog, Toast } from '@/ui';

const CARD = 'flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

/** 08.02 — معرض حالات التأكيد والتنبيهات المباشرة (مرجع للفريق، يظهر في وضع المحاكاة فقط) */
export function ConfirmationsShowcasePage() {
  const [financialOpen, setFinancialOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useHeaderMeta({
    title: 'حالات التأكيد والتنبيهات المباشرة',
    breadcrumb: [
      { label: 'الرئيسية', href: `#${PATHS.admin.home}` },
      { label: 'المكونات المشتركة' },
      { label: 'حالات التأكيد' },
    ],
  });

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <section className={CARD}>
        <h2 className="m-0 text-sm/6 font-semibold text-heading">التنبيهات المباشرة وتذكيرات الاستحقاق</h2>
        <Alert tone="info" title="وصل طلب سحب جديد REQ-427">
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs text-primary-text">جديد</span>
        </Alert>
        <Alert tone="warning" title="تذكير: يستحق طلب سحب رأس مال REQ-408 خلال 48 ساعة" />
      </section>

      <section className={CARD}>
        <h2 className="m-0 text-sm/6 font-semibold text-heading">تعارض الحالة والإجراءات المعلّقة</h2>
        <Alert tone="danger" title="تمت معالجة هذا الطلب من قبل أدمن آخر قبل قليل">
          حدّث الصفحة لعرض الحالة النهائية.
        </Alert>
        <Button disabled className="w-full justify-center">
          إجراء مستحيل أثناء المعالجة
        </Button>
      </section>

      <section className={CARD}>
        <h2 className="m-0 text-sm/6 font-semibold text-heading">تأكيد عملية مالية حساسة</h2>
        <p className="m-0 text-sm/6 text-text-muted">هل تؤكد اعتماد العملية بقيمة 5,000.00 USD؟ لا يمكن التراجع بعد الاعتماد.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary">إلغاء</Button>
          <Button onClick={() => setFinancialOpen(true)}>تأكيد الاعتماد</Button>
        </div>
      </section>

      <section className={CARD}>
        <h2 className="m-0 text-sm/6 font-semibold text-warning">تغييرات غير محفوظة</h2>
        <p className="m-0 text-sm/6 text-text-muted">لديك تعديلات غير محفوظة في هذه الصفحة. هل تريد المغادرة دون حفظ؟</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary">البقاء في الصفحة</Button>
          <Button variant="danger" onClick={() => setLeaveOpen(true)}>
            تجاهل التغييرات
          </Button>
        </div>
      </section>

      {financialOpen && (
        <ConfirmDialog
          open
          id="showcase-financial"
          title="اعتماد العملية المالية؟"
          amount="5000.00"
          currency="USD"
          amountLabel="قيمة العملية"
          amountTone="capital"
          confirmLabel="تأكيد الاعتماد"
          cancelLabel="إلغاء"
          onCancel={() => setFinancialOpen(false)}
          onConfirm={() => {
            setFinancialOpen(false);
            setToast('تم اعتماد العملية (عرض توضيحي، لا أثر فعلي).');
          }}
        >
          <p className="m-0 text-sm/5.5 text-text-muted">لا يمكن التراجع بعد الاعتماد.</p>
        </ConfirmDialog>
      )}

      {leaveOpen && (
        <ConfirmDialog
          open
          id="showcase-leave"
          title="تجاهل التغييرات غير المحفوظة؟"
          confirmLabel="تجاهل التغييرات"
          cancelLabel="البقاء في الصفحة"
          onCancel={() => setLeaveOpen(false)}
          onConfirm={() => {
            setLeaveOpen(false);
            setToast('تم تجاهل التغييرات (عرض توضيحي).');
          }}
        >
          <p className="m-0 text-sm/5.5 text-text-muted">ستفقد كل التعديلات التي لم تُحفظ بعد.</p>
        </ConfirmDialog>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone="success" message={toast} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
