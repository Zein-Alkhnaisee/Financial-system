import { Building2, CircleCheckBig, CirclePause } from 'lucide-react';
import { useAnimatedInteger } from '@/hooks/useCountUp.ts';
import { StatTile } from './StatTile.tsx';

const MONTH = 30 * 86_400_000;

/** أعداد الشركات: الإجمالي وما أُضيف حديثًا، ثم النشطة والموقوفة بحصتها من الإجمالي */
export function CompanyStats({ createdAt, generatedAt, active, suspended }: { createdAt: string[]; generatedAt: string; active: number; suspended: number }) {
  const total = createdAt.length;
  const since = new Date(generatedAt).getTime() - MONTH;
  const recent = createdAt.filter((iso) => new Date(iso).getTime() > since).length;
  const shown = { total: useAnimatedInteger(total), active: useAnimatedInteger(active), suspended: useAnimatedInteger(suspended) };
  return (
    <dl aria-label="حالة الشركات" className="rl-stage m-0 grid gap-3 min-[640px]:grid-cols-3 min-[1280px]:gap-5">
      <StatTile featured icon={Building2} tone="var(--accent)" label="إجمالي الشركات" value={shown.total} hint={recent > 0 ? <><bdi dir="ltr" className="font-bold text-white">+{recent}</bdi> خلال آخر 30 يومًا</> : 'منذ البداية'} />
      <StatTile icon={CircleCheckBig} tone="var(--success)" label="الشركات النشطة" value={shown.active} share={active / total} hint={<ShareOfTotal share={active / total} />} />
      <StatTile icon={CirclePause} tone="var(--danger)" label="الشركات الموقوفة" value={shown.suspended} share={suspended / total} hint={<ShareOfTotal share={suspended / total} />} />
    </dl>
  );
}

const ShareOfTotal = ({ share }: { share: number }) => <><bdi dir="ltr">{Math.round(share * 100)}%</bdi> من إجمالي الشركات</>;
