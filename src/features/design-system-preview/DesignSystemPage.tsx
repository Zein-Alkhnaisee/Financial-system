import { useState } from 'react';
import {
  Alert, Amount, Button, Checkbox, ConfirmDialog, EmptyState, Select, Skeleton, StatCard,
  StatusBadge, Stepper, Switch, Tabs, TextField, Toast, WalletCard,
} from '@/design-system';

function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
      <h2 className="m-0 text-[18px] leading-7 font-semibold text-heading">{title}</h2>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </section>
  );
}

/** صفحة معاينة للمكوّنات وحالاتها (بديل خفيف عن Storybook) */
export function DesignSystemPage() {
  const [dialog, setDialog] = useState(false);
  const [tab, setTab] = useState('all');
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 p-6">
      <Section title="الأزرار">
        <Button variant="accent">إضافة مساهم</Button>
        <Button>حفظ</Button>
        <Button variant="secondary">إلغاء</Button>
        <Button variant="ghost">عرض</Button>
        <Button variant="danger">إيقاف</Button>
        <Button loading>حفظ</Button>
        <Button disabled>معطّل</Button>
      </Section>
      <Section title="المبالغ">
        <Amount value="12450.75" currency="USD" tone="capital" size="lg" />
        <Amount value="400.00" currency="USD" tone="profit" showSign />
        <Amount value="-1250.50" currency="USD" showSign />
      </Section>
      <Section title="المحفظة والمؤشرات">
        <WalletCard capital="10000.00" profit="400.00" currency="USD" title="محفظة أحمد" />
        <StatCard label="عدد المساهمين" value="128" hint="نشط" />
      </Section>
      <Section title="الحقول">
        <TextField id="ds-name" label="الاسم" hint="كما في الهوية" />
        <TextField id="ds-err" label="رقم الهاتف" dir="ltr" error="رقم الهاتف مسجَّل لمساهم آخر" />
        <Select id="ds-cur" label="العملة" options={[{ value: 'USD', label: 'دولار' }, { value: 'TRY', label: 'ليرة تركية' }]} />
        <Checkbox id="ds-ck" label="التوزيع على الكل" />
        <Switch id="ds-sw" label="تفعيل التحقق الثنائي" />
      </Section>
      <Section title="الحالات والتنبيهات">
        <StatusBadge status="pending" label="قيد المراجعة" />
        <StatusBadge status="approved" label="موافَق عليه" />
        <StatusBadge status="rejected" label="مرفوض" />
        <Alert tone="warning" title="مهلة الشهر">المبلغ لا يأخذ ربحًا خلال المهلة.</Alert>
        <Toast tone="success" message="تمت إضافة المساهم" />
      </Section>
      <Section title="التنقل والتأكيد">
        <Tabs label="الطلبات" tabs={[{ key: 'all', label: 'الكل' }, { key: 'pending', label: 'قيد المراجعة', count: 3 }]} activeKey={tab} onChange={setTab} />
        <Stepper steps={['البيانات', 'رأس المال', 'التأكيد']} current={1} />
        <Button onClick={() => setDialog(true)}>اعتماد التوزيع</Button>
        <ConfirmDialog
          open={dialog}
          title="اعتماد التوزيع"
          amount="8000.00"
          amountLabel="المبلغ الموزَّع"
          currency="USD"
          confirmLabel="اعتماد التوزيع"
          onConfirm={() => setDialog(false)}
          onCancel={() => setDialog(false)}
        >
          سيُضاف الربح إلى محافظ المساهمين المختارين فورًا.
        </ConfirmDialog>
      </Section>
      <Section title="التحميل والفراغ">
        <Skeleton width={240} height={24} />
        <EmptyState title="لا يوجد مساهمون بعد" description="أضف أول مساهم ليظهر هنا." />
      </Section>
    </div>
  );
}
