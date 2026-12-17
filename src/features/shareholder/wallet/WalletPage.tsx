import { Button, WalletCard } from '@/design-system';

export function WalletPage() {
  // TODO: GET /app/wallet. المبالغ نصوص كما ترجع من الـ API
  // TODO: كل زر هنا يفتح شاشته ثم ConfirmDialog قبل الإرسال (عمليات مالية)
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <WalletCard title="محفظتي" capital="10000.00" profit="400.00" currency="USD" capitalNote="رأس المال" profitNote="قابل للسحب في أي وقت" />
      <div className="flex flex-wrap gap-3">
        <Button>سحب الربح</Button>
        <Button variant="secondary">إضافة الربح لرأس المال</Button>
        <Button variant="secondary">طلب سحب رأس المال</Button>
      </div>
    </div>
  );
}
