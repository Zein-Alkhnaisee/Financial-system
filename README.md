# Reemlink Frontend

واجهة نظام ريملينك (عربي RTL، فاتح وداكن). المشروع يستخدم React 18 وTypeScript، ويحتوي على واجهة ويب للمساهمين وتطبيق سطح مكتب للأدمن عبر Electron.

## المتطلبات

- Node.js 22.12 أو أحدث (موصى به إصدار LTS حديث)
- npm 10 أو أحدث

## التثبيت والتشغيل

```bash
npm install
npm run dev:desktop       # تشغيل تطبيق الأدمن داخل Electron
npm run dev:admin         # تشغيل لوحة الأدمن في المتصفح
npm run dev:web           # تشغيل موقع المساهمين في المتصفح
```

## الفحص والاختبارات

```bash
npm run typecheck
npm run lint
npm test
```

## بناء وتغليف التطبيق

```bash
npm run build:desktop     # بناء ملفات Electron إلى out/
npm run package:win      # إنشاء مثبت Windows بصيغة NSIS
npm run package:mac      # إنشاء DMG لنظام macOS (على جهاز macOS)
npm run package:linux    # إنشاء AppImage لنظام Linux
```

ملفات التثبيت تظهر في مجلد `release/`. تغليف Windows يحتاج بيئة Windows أو بيئة بناء متوافقة. يجب توقيع التطبيق قبل توزيعه على نطاق واسع.

## الهيكلية

```
electron/
├─ main/index.ts          # عملية Electron الرئيسية
└─ preload/index.ts       # جسر آمن محدود بين Electron والواجهة
src/                      # واجهة React (كل ملفات JS/JSX حُوّلت إلى TS/TSX)
├─ components/
├─ configs/
├─ design-system/
├─ features/
├─ layouts/
├─ routes/
├─ store/
└─ utils/
electron.vite.config.ts   # إعداد بناء main / preload / renderer
vite.config.ts            # إعداد Vite للويب والاختبارات
```

## الأمان في Electron

- `contextIsolation` مفعّل.
- `nodeIntegration` معطّل.
- `sandbox` مفعّل.
- لا تُتاح واجهات Node مباشرة داخل React؛ التواصل يكون فقط عبر API محدودة في preload.
- الروابط الخارجية من نوع HTTPS تُفتح في المتصفح الافتراضي.

## فصل الواجهات

| النظام | من يستخدمه | المسار | البناء |
|---|---|---|---|
| لوحة الأدمن | الأدمن (Electron أو المتصفح) | `/admin/*` | `npm run build:desktop` أو `npm run build:admin` |
| موقع المساهمين | المساهم | `/app/*` | `npm run build:web` |

## قواعد المشروع

1. المبلغ يبقى `string` ولا يتحول إلى `number`، ويُعرض عبر `Amount` فقط.
2. كل شاشة تجلب بيانات تمرّ على `AsyncState` (تحميل، فارغة، خطأ، بيانات).
3. كل عملية مالية تمرّ على `ConfirmDialog` يعرض المبلغ.
4. رأس المال `capital` والربح `success` لا يتبادلان الألوان.
5. الواجهة عربية RTL، بينما الأرقام والمبالغ وأرقام الهواتف تبقى LTR.
6. الواجهات الحالية ما زالت نماذج بداية، والربط الفعلي مع API والوظائف المالية يحتاج استكمالاً.

## شاشات دخول الأدمن

المسارات: `/admin/login` و`/admin/forgot-password` و`/admin/reset-password?token=...`. الكود في `src/features/admin/auth/` والهيكل في `src/layouts/AuthLayout/`.
الربط الفعلي مع الـ API مؤجَّل (TODO(F5) في `adminAuthApi.ts`). في وضع `VITE_USE_MOCKS=true` تجرّب الحالات بهذه المدخلات: كلمة المرور `wrong-password` (بيانات خاطئة)، بريد يبدأ بـ `locked` (محاولات كثيرة)، بريد يبدأ بـ `suspended` (حساب موقوف)، والرابط `?token=expired` (رابط منتهٍ).
