import { Amount, Button, DataTable, StatusBadge } from '@/design-system';
import { AsyncState } from '@/components';

// بيانات مؤقتة. المبالغ نصوص كما سترجع من الـ API، وليست أرقامًا
const ROWS = [
  { id: 1, name: 'أحمد', phone: '+963 944 000 001', capital: '10000.00', profit: '400.00', status: 'active' },
  { id: 2, name: 'سامي', phone: '+90 532 000 0002', capital: '5000.00', profit: '200.00', status: 'active' },
  { id: 3, name: 'ليلى', phone: '+49 151 0000 003', capital: '5000.00', profit: '0.00', status: 'suspended' },
];

const COLUMNS = [
  { key: 'name', label: 'الاسم' },
  { key: 'phone', label: 'الهاتف', render: (r) => <bdi dir="ltr">{r.phone}</bdi> },
  { key: 'capital', label: 'رأس المال', align: 'end', render: (r) => <Amount value={r.capital} currency="USD" tone="capital" /> },
  { key: 'profit', label: 'الربح المتاح', align: 'end', render: (r) => <Amount value={r.profit} currency="USD" tone="profit" /> },
  { key: 'status', label: 'الحالة', render: (r) => <StatusBadge status={r.status} label={r.status === 'active' ? 'نشط' : 'موقوف'} /> },
];

export function ShareholdersPage() {
  // TODO(F10): استبدلها بـ useQuery
  const query = { isLoading: false, isError: false, data: ROWS, refetch: () => {} };
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button variant="accent">إضافة مساهم</Button>
      </div>
      <AsyncState
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={!query.data?.length}
        onRetry={query.refetch}
        empty={{ title: 'لا يوجد مساهمون بعد', description: 'أضف أول مساهم ليظهر هنا.' }}
      >
        <DataTable columns={COLUMNS} rows={query.data} />
      </AsyncState>
    </div>
  );
}
