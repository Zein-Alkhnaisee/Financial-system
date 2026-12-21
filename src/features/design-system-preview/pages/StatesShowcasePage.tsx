import { useState } from 'react';
import { SearchX, Inbox, WifiOff } from 'lucide-react';
import { useHeaderMeta } from '@/layouts/DashboardLayout';
import { PATHS } from '@/configs/paths';
import { Alert, Button, EmptyState, Skeleton, TextField } from '@/ui';

const CARD = 'flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className={CARD}>
      {title && <h2 className="m-0 text-sm/6 font-semibold text-heading">{title}</h2>}
      {children}
    </section>
  );
}

/** 08.01 — معرض حالات التحميل والفراغ والأخطاء (مرجع للفريق، يظهر في وضع المحاكاة فقط) */
export function StatesShowcasePage() {
  const [amount, setAmount] = useState('-500.00');
  const [offlineRetried, setOfflineRetried] = useState(false);

  useHeaderMeta({
    title: 'حالات التحميل والفراغ والأخطاء',
    breadcrumb: [
      { label: 'الرئيسية', href: `#${PATHS.admin.home}` },
      { label: 'المكونات المشتركة' },
      { label: 'حالات التحميل والفراغ والأخطاء' },
    ],
  });

  const negative = amount.trim().startsWith('-');

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Panel title="حالة التحميل (Skeleton)">
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="جارٍ التحميل">
          <Skeleton height={14} />
          <Skeleton height={40} />
          <Skeleton height={40} />
        </div>
      </Panel>

      <Panel>
        <EmptyState
          icon={<Inbox size={40} strokeWidth={1.5} />}
          title="لا توجد بيانات مسجلة بعد"
          description="ستظهر هنا السجلات فور إضافتها، ولا حاجة لتحديث الصفحة."
        />
      </Panel>

      <Panel title="حقل مبلغ بخطأ تحقق">
        <TextField
          id="states-amount"
          label="المبلغ المطلوب لإنشاء الإيداع (مطلوب)"
          dir="ltr"
          value={amount}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAmount(e.target.value)}
          error={negative ? 'لا يمكن إدخال مبلغ سالب. أدخل قيمة أكبر من صفر.' : undefined}
        />
      </Panel>

      <Panel>
        <EmptyState
          icon={<SearchX size={40} strokeWidth={1.5} />}
          title="لا توجد نتائج مطابقة للبحث"
          description="جرّب تعديل كلمات البحث أو إزالة الفلتر والمحاولة."
        />
      </Panel>

      <div className="flex flex-col gap-3 lg:col-span-2" aria-label="الشرائط والتنبيهات">
        <Alert tone="success" title="تم تنفيذ العملية المالية وتسجيلها بنجاح" />
        <Alert tone="danger" title="لم تُنفَّذ العملية">
          تعذّر إتمام العملية المالية. يرجى المحاولة مرة أخرى أو مراجعة السجل.
        </Alert>
        <Alert
          tone="info"
          title={
            <span className="inline-flex items-center gap-2">
              <WifiOff size={15} aria-hidden="true" />
              {offlineRetried ? 'جارٍ إعادة المحاولة…' : 'انقطع الاتصال بالخادم'}
            </span>
          }
          action={
            <Button variant="secondary" size="sm" onClick={() => setOfflineRetried(true)}>
              إعادة المحاولة
            </Button>
          }
        />
        <Alert tone="warning" title="صلاحية مرفوضة">
          هذا الإجراء مخصص للسوبر أدمن فقط.
        </Alert>
      </div>
    </div>
  );
}
