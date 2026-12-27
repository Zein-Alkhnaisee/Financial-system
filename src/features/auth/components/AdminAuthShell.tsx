import type { ReactNode } from 'react';
import { CheckCircle2, KeyRound, Landmark, Link2, LockKeyhole, LogOut, MailCheck, ShieldCheck, Smartphone, Timer, type LucideIcon } from 'lucide-react';
import { env } from '@/configs/env';
import { AuthCardLayout, AuthSplitLayout } from '@/layouts/AuthLayout';
import { AuthArt, type AuthArtName } from './AuthArt.tsx';
import { BACKUP_CODES_TOTAL } from '../mocks/twoFactorAccount.mock.ts';

const BARS = [28, 36, 44, 52, 66, 88];
/** ذهب يصعد من أسفل العمود بقدر share، والباقي أبيض شفاف: يزيد من عمود لآخر */
const goldFill = (share: number) => `linear-gradient(to top, rgb(247 188 70 / ${0.35 + share * 0.6}), rgb(253 217 116 / ${0.25 + share * 0.65}) ${share * 100}%, rgb(255 255 255 / 0.28) ${share * 100 + 22}%)`;

interface VisualRow {
  icon?: LucideIcon;
  iconClass?: string;
  label: string;
  value: string;
  valueClass?: string;
}

interface Screen {
  headline: string;
  highlight: string;
  description: string;
  rows: VisualRow[];
  badge?: string;
  /** false: بطاقة بلا عملات وأعمدة */
  market?: boolean;
  /** false: بلا شارة 2FA أسفل البطاقة */
  chip?: boolean;
  chipText?: string;
  /** ترويسة داخل البطاقة (01.08) */
  title?: { label: string; caption: string };
  /** رسم يحل محل البطاقة (01.12 – 01.15) */
  art?: AuthArtName;
}

/** أسطر البطاقة الزخرفية ونص اللوحة يختلفان حسب الشاشة (الفيغما 01.02 – 01.05) */
const DEFAULT_ROWS: VisualRow[] = [
  { icon: CheckCircle2, iconClass: 'text-[#4ADE80]', label: 'توزيع أرباح شهري', value: 'معتمد' },
  { icon: Landmark, iconClass: 'text-accent', label: 'إيداع رأس مال جديد', value: 'مسجّل' },
];
const DEFAULT_TEXT = {
  headline: 'أموال المساهمين بوضوح،',
  highlight: 'رقمًا رقمًا.',
  description: 'رأس المال والأرباح والطلبات في مكان واحد، وكل عملية مسجّلة بمن نفّذها ومتى.',
};
const SCREENS = {
  default: { ...DEFAULT_TEXT, rows: DEFAULT_ROWS },
  login: { ...DEFAULT_TEXT, rows: DEFAULT_ROWS, chipText: 'مدة الجلسة 12 ساعة · خمول 15 دقيقة', badge: env.useMocks ? 'نموذج عرض تفاعلي' : undefined },
  forgot: {
    headline: 'حماية الحسابات الإدارية،',
    highlight: 'بمعايير مؤسسية.',
    description: 'كل طلب استعادة أو تغيير في صلاحيات الوصول يُسجّل تلقائيًا في سجل التدقيق لضمان أعلى درجات الأمان.',
    rows: [
      { icon: MailCheck, iconClass: 'text-on-sidebar-muted', label: 'استعادة مشفّرة بالبريد', value: 'مرة واحدة' },
      { icon: Timer, iconClass: 'text-accent', label: 'صلاحية الرابط المحدودة', value: '30 دقيقة' },
    ],
  },
  'new-password': {
    ...DEFAULT_TEXT,
    rows: [
      { icon: LockKeyhole, iconClass: 'text-on-sidebar-muted', label: 'تشفير كامل لكلمات المرور', value: 'مفعّل' },
      { icon: LogOut, iconClass: 'text-accent', label: 'إنهاء الجلسات السابقة', value: 'تلقائي' },
    ],
  },
  'reset-done': { ...DEFAULT_TEXT, rows: [] },
  'first-login': {
    headline: 'بداية آمنة،',
    highlight: 'لإدارة موثوقة.',
    description: 'تفعيل كلمة مرورك الخاصة والتحقق الثنائي يضمن حماية كاملة لعمليات المساهمين والأرباح.',
    market: false,
    rows: [
      { icon: KeyRound, iconClass: 'text-accent', label: 'تحديث كلمة المرور المؤقتة', value: 'الخطوة الحالية', valueClass: 'text-accent' },
      { icon: Smartphone, iconClass: 'text-on-sidebar-muted', label: 'ربط تطبيق المصادقة 2FA', value: 'التالي' },
      { icon: ShieldCheck, iconClass: 'text-on-sidebar-muted', label: 'حفظ رموز الاسترداد', value: 'إلزامي' },
    ],
  },
  'two-factor-setup': {
    headline: 'طبقة أمان إضافية،',
    highlight: 'لكل جلسة إدارية.',
    description: 'التحقق بخطوتين يحمي حسابك حتى في حال تعرّض كلمة المرور للخطر.',
    badge: 'حماية 2FA',
    market: false,
    title: { label: 'مصادقة ثنائية نشطة', caption: 'TOTP · RFC 6238' },
    rows: [
      { label: 'حماية تسجيل الدخول', value: 'مفعّلة', valueClass: 'text-accent' },
      { label: 'رموز استرداد احتياطية', value: `${BACKUP_CODES_TOTAL} رموز` },
    ],
  },
  'backup-codes': {
    headline: 'جاهز للعمل،',
    highlight: 'بأعلى درجات الأمان.',
    description: 'يمكنك إعادة توليد رموز استرداد جديدة في أي وقت من صفحة إعدادات الحساب والأمان.',
    badge: 'حماية 2FA',
    market: false,
    chip: false,
    rows: [
      { label: 'حالة التحقق الثنائي', value: 'جاهز ومفعّل', valueClass: 'text-accent' },
      { label: 'الرموز المتاحة', value: `${BACKUP_CODES_TOTAL} / ${BACKUP_CODES_TOTAL}` },
    ],
  },
  'two-factor-login': { ...DEFAULT_TEXT, badge: 'جلسة محمية', market: false, chip: false, rows: [] },
  'change-email': {
    headline: 'تحديث آمن،',
    highlight: 'بصلاحية موثقة.',
    description: 'كل تغيير في بيانات التواصل الإدارية يتطلب تحققًا ثنائي الخطوات لحماية الحساب.',
    badge: 'تحديث الهوية',
    art: 'change-email',
    rows: [],
  },
  'verify-email': {
    headline: 'تحديث آمن،',
    highlight: 'دون انقطاع.',
    description: 'يبقى بريدك السابق فعالًا حتى تؤكد ملكيتك للبريد الجديد.',
    badge: 'توثيق البريد',
    art: 'verify-email',
    rows: [],
  },
  'email-changed': {
    headline: 'حسابك محدث،',
    highlight: 'وجاهز للمتابعة.',
    description: 'تم تسجيل تحديث البريد الإلكتروني في سجل التدقيق الإداري.',
    badge: 'توثيق مكتمل',
    art: 'email-changed',
    rows: [],
  },
  'accept-invite': {
    headline: 'الانضمام آمن،',
    highlight: 'وصلاحيات واضحة.',
    description: 'رأس المال والأرباح والطلبات في مكان واحد، وكل عملية مسجّلة بمن نفّذها ومتى.',
    badge: 'دعوة رسمية',
    art: 'invite',
    rows: [],
  },
  'session-expired': {
    headline: 'أمان مستمر،',
    highlight: 'حتى عند التوقف.',
    description: 'إغلاق الجلسة تلقائيًا يمنع أي وصول غير مصرح به عند ترك الجهاز دون مراقبة.',
    badge: 'حماية تلقائية',
    art: 'session-expired',
    rows: [],
  },
} satisfies Record<string, Screen>;

/** بطاقة زجاجية مائلة للأبيض، يظهر شعار الشركة مموّهًا خلفها (زخرفي فقط) */
function AdminControlVisual({ rows = DEFAULT_ROWS, market = true, chip = true, chipText = '2FA · سجل تدقيق كامل', title }: Partial<Pick<Screen, 'rows' | 'market' | 'chip' | 'chipText' | 'title'>>) {
  return (
    <div className={`relative mx-auto w-full max-w-96 select-none ${chip ? 'pb-4' : ''}`} aria-hidden="true">
      <div className={`flex flex-col gap-3 rounded-[20px] border border-white/40 bg-linear-to-b from-white/28 to-white/18 backdrop-blur-[2px] p-5 ${chip ? 'pb-10' : ''}`}>
        {title && (
          <div className="flex items-center gap-3 border-b border-white/20 pb-3">
            <span className="inline-flex size-11 items-center justify-center rounded-[14px] border border-accent/40 bg-accent/14 text-accent">
              <Smartphone size={18} />
            </span>
            <span className="flex flex-col">
              <span className="text-sm/5 font-semibold text-on-sidebar">{title.label}</span>
              <bdi dir="ltr" className="self-start text-[11px]/4 text-on-sidebar/85">{title.caption}</bdi>
            </span>
          </div>
        )}
        {market && (
          <>
        {/* شارات العملات الثلاث */}
        <div dir="ltr" className="grid grid-cols-3 gap-2.5">
          <div className="flex flex-col gap-1.5 rounded-[14px] border border-white/20 px-3 py-3">
            <span className="text-[11px]/4 text-on-sidebar/85">USD</span>
            <bdi dir="ltr" className="text-sm/5 font-semibold text-on-sidebar/85 tabular-nums">$840K</bdi>
          </div>
          <div className="flex flex-col gap-1.5 rounded-[14px] border border-white/20 px-3 py-3">
            <span className="text-[11px]/4 text-on-sidebar/85">EUR</span>
            <bdi dir="ltr" className="text-sm/5 font-semibold text-on-sidebar tabular-nums">€215K</bdi>
          </div>
          <div className="flex flex-col gap-1.5 rounded-[14px] border border-accent/50 bg-[#0A1F51]/45 px-3 py-3">
            <span className="flex items-center justify-between gap-1 text-[11px]/4 text-accent">
              GOLD <Link2 size={14} />
            </span>
            <bdi dir="ltr" className="text-sm/5 font-semibold text-accent tabular-nums">1,420g</bdi>
          </div>
        </div>

        {/* أعمدة الأداء المصغّرة */}
        <div className="flex h-20 items-end [@media(max-height:700px)]:hidden justify-between gap-2.5 rounded-[14px] border border-white/20 px-3.5 py-3.5">
          {BARS.map((pct, i) => (
            <span
              key={i}
              className="w-full origin-bottom rounded-[6px] animate-bar-grow"
              style={{ height: `${pct}%`, animationDelay: `${i * 70}ms`, backgroundImage: goldFill((i + 1) / BARS.length) }}
            />
          ))}
        </div>

          </>
        )}

        {rows.length > 0 && (
          <div className="mt-1 flex flex-col gap-2 text-[13px]/5">
            {rows.map(({ icon: Icon, iconClass, label, value, valueClass }) => (
              <div key={label} className="flex items-center justify-between gap-2 rounded-[14px] border border-white/20 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-on-sidebar">
                  {Icon && <Icon size={14} className={iconClass} />}
                  {label}
                </span>
                <span className={`text-xs/4.5 ${valueClass ?? 'text-on-sidebar/85'}`}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* شارة الأمان: أسفل يسار البطاقة */}
      {chip && <div className="absolute bottom-0 left-5 flex items-center gap-2 rounded-full border border-accent/30 bg-[#0A1F51]/90 px-4 py-2 text-xs/5 text-on-sidebar">
        <ShieldCheck size={14} className="text-accent" />
        <span>{chipText}</span>
      </div>}
    </div>
  );
}

/** نص لوحة الهوية وبطاقتها في شاشات دخول الأدمن */
export function AdminAuthSplit({ children, variant = 'default', account }: { children: ReactNode; variant?: keyof typeof SCREENS; account?: string }) {
  const screen: Screen = SCREENS[variant];
  // شاشة كود الدخول (01.10) تعرض الحساب ونوع التحقق
  const rows = account
    ? [
        { label: 'الحساب', value: account },
        { label: 'نوع التحقق', value: 'رمز مؤقت 30 ثانية', valueClass: 'text-accent' },
      ]
    : screen.rows;
  return (
    <AuthSplitLayout
      headline={screen.headline}
      highlight={screen.highlight}
      description={screen.description}
      badge={screen.badge}
      footer="لوحة الإدارة · نسخة سطح المكتب"
      visual={screen.art ? <AuthArt name={screen.art} /> : <AdminControlVisual rows={rows} market={screen.market} chip={screen.chip} chipText={screen.chipText} title={screen.title} />}
    >
      {children}
    </AuthSplitLayout>
  );
}

export function AdminAuthCard({ children }: { children: ReactNode }) {
  return <AuthCardLayout>{children}</AuthCardLayout>;
}
