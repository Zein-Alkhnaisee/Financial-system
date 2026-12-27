#!/usr/bin/env node
// فحص دخاني لكل مسارات الـ API المربوطة بالواجهة. بلا اعتماديات.
//   node scripts/api-smoke.mjs                      ← المسارات العامة فقط
//   SMOKE_EMAIL=... SMOKE_PASSWORD=... node scripts/api-smoke.mjs        ← + المحمية (قراءة فقط)
//   ... SMOKE_MUTATE=1 node scripts/api-smoke.mjs   ← + دورة دعوة كاملة (إنشاء، إعادة إرسال، إلغاء)
//   ... SMOKE_CREATE_SHAREHOLDER=1 ...               ← + إضافة مساهم تجريبي (لا يُحذف من الخادم!)
// متغيرات: API_URL (الافتراضي staging)، SMOKE_ADMIN_ID (يجرّب إيقاف/تفعيل هذا الأدمن، مع SMOKE_MUTATE)
import { readFileSync } from 'node:fs';

const API = (process.env.API_URL ?? 'https://staging-financial-api.reemlink.com/api/v1').replace(/\/+$/, '');
const { SMOKE_EMAIL: EMAIL, SMOKE_PASSWORD: PASSWORD, SMOKE_MUTATE: MUTATE, SMOKE_ADMIN_ID: ADMIN_ID, SMOKE_CREATE_SHAREHOLDER: CREATE_SH } = process.env;

let pass = 0;
let fail = 0;
let skipped = 0;
let token = null;

async function call(method, path, { body, auth = true, query } = {}) {
  const qs = query ? `?${new URLSearchParams(query)}` : '';
  const res = await fetch(`${API}${path}${qs}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ليس JSON */ }
  return { status: res.status, json };
}

function check(name, ok, detail = '') {
  if (ok) { pass += 1; console.log(`  ✔ ${name}`); } else { fail += 1; console.log(`  ✘ ${name} ${detail}`); }
}
const skip = (name, why) => { skipped += 1; console.log(`  - ${name} (تخطّي: ${why})`); };
const short = (r) => `[${r.status} ${r.json?.code ?? ''}]`;

function permKeysInProject() {
  try {
    const src = readFileSync(new URL('../src/configs/permissions.ts', import.meta.url), 'utf8');
    return [...src.matchAll(/:\s*'([a-z_]+\.[a-z_.]+)'/g)].map((m) => m[1]);
  } catch { return []; }
}

console.log(`API: ${API}\n\n== عامة ==`);
let r = await call('GET', '/health', { auth: false });
check('GET /health', r.status === 200 && r.json?.data?.status === 'ok', short(r));

r = await call('POST', '/admin/auth/login', { auth: false, body: { email: 'nobody-smoke@example.com', password: 'x' } });
check('POST /admin/auth/login (خاطئ) ← 422 INVALID_CREDENTIALS', r.status === 422 && r.json?.code === 'INVALID_CREDENTIALS', short(r));

r = await call('POST', '/admin/auth/forgot-password', { auth: false, body: { email: 'nobody-smoke@example.com' } });
check('POST /admin/auth/forgot-password ← 200 لأي بريد', r.status === 200, short(r));

r = await call('POST', '/admin/auth/reset-password', { auth: false, body: { email: 'a@b.com', token: 'bogus', password: 'Secret123', password_confirmation: 'Secret123' } });
check('POST /admin/auth/reset-password (رابط خاطئ) ← 422 INVALID_RESET_TOKEN', r.status === 422 && r.json?.code === 'INVALID_RESET_TOKEN', short(r));

r = await call('GET', '/invitations/bogus-token', { auth: false });
check('GET /invitations/{token} (خاطئ) ← 404', r.status === 404, short(r));

r = await call('POST', '/invitations/bogus-token/accept', { auth: false, body: { name: 'x', password: 'Secret123', password_confirmation: 'Secret123' } });
check('POST /invitations/{token}/accept (خاطئ) ← 404', r.status === 404, short(r));

r = await call('GET', '/admin/auth/me', { auth: false });
check('GET /admin/auth/me بلا توكن ← 401', r.status === 401 && r.json?.code === 'UNAUTHENTICATED', short(r));

console.log('\n== محمية (قراءة) ==');
if (!EMAIL || !PASSWORD) {
  skip('كل المسارات المحمية', 'ضع SMOKE_EMAIL و SMOKE_PASSWORD');
} else {
  r = await call('POST', '/admin/auth/login', { auth: false, body: { email: EMAIL, password: PASSWORD } });
  check('POST /admin/auth/login', r.status === 200 && r.json?.data?.token, short(r));
  token = r.json?.data?.token ?? null;
  const me = r.json?.data?.admin;
  if (token) {
    console.log(`    الحساب: ${me.name} · super=${me.is_super_admin} · platform=${me.is_platform_admin} · صلاحيات=${me.permissions.length}`);
    r = await call('GET', '/admin/auth/me');
    check('GET /admin/auth/me', r.status === 200 && r.json?.data?.email === me.email, short(r));

    const TENANTS = '/platform/tenants';
    if (me.is_platform_admin) {
      // مدير المنصة: الشركات فقط، ولا يصل لمسارات أدمن الشركة
      r = await call('GET', TENANTS, { query: { per_page: 100 } });
      check('GET /platform/tenants', r.status === 200 && Array.isArray(r.json?.data), short(r));
      const tenants = r.json?.data ?? [];
      console.log(`    الشركات: ${tenants.map((t) => `${t.name} (${t.status})`).join('، ')}`);
      if (tenants[0]) {
        r = await call('GET', `${TENANTS}/${tenants[0].id}`);
        check('GET /platform/tenants/{id}', r.status === 200 && Array.isArray(r.json?.data?.status_history), short(r));
      } else skip('GET /platform/tenants/{id}', 'لا توجد شركات');
      r = await call('GET', `${TENANTS}/provisioning-requests`);
      check('GET /platform/tenants/provisioning-requests', r.status === 200 && Array.isArray(r.json?.data), short(r));
      const request = r.json?.data?.[0];
      if (request) {
        r = await call('GET', `${TENANTS}/provisioning-requests/${request.id}`);
        check('GET /platform/tenants/provisioning-requests/{id}', r.status === 200 && r.json?.data?.id === request.id, short(r));
      } else skip('GET /platform/tenants/provisioning-requests/{id}', 'لا توجد طلبات');
      // معرّف غير موجود: يثبت المسار دون تغيير أي حساب
      r = await call('POST', `${TENANTS}/999999999/super-admin-recovery`, { body: { new_email: 'nobody-smoke@example.com', reason: 'smoke test' } });
      check('POST /platform/tenants/{id}/super-admin-recovery (غير موجودة) ← 404', r.status === 404, short(r));
      skip('إنشاء شركة وإيقافها ودعوة السوبر أدمن', 'لا تُحذف من الخادم، جرّبها من الواجهة');
      await call('POST', '/admin/auth/logout');
      console.log(`\nالنتيجة: ${pass} نجح · ${fail} فشل · ${skipped} تخطّي`);
      process.exit(fail ? 1 : 0);
    }
    r = await call('GET', TENANTS);
    check('GET /platform/tenants لأدمن الشركة ← 403', r.status === 403, short(r));

    if (me.is_super_admin) {
      r = await call('GET', '/admin/permissions');
      check('GET /admin/permissions', r.status === 200 && Array.isArray(r.json?.data), short(r));
      const catalog = (r.json?.data ?? []).map((p) => p.key);
      // مفاتيح للواجهة فقط (سوبر أدمن / مدير المنصة): لا يعرفها الكتالوج
      const UI_ONLY = ['platform.companies.view', 'invites.manage', 'security.view'];
      const mine = permKeysInProject().filter((k) => !UI_ONLY.includes(k));
      const missing = mine.filter((k) => !catalog.includes(k));
      const extra = catalog.filter((k) => !mine.includes(k));
      console.log(`    كتالوج الخادم: ${catalog.join(', ')}`);
      check('مفاتيح PERM كلها موجودة في الكتالوج', missing.length === 0, `ناقصة عند الخادم: ${missing.join(', ')}`);
      if (extra.length) console.log(`    ⚠ عند الخادم ولا يعرفها المشروع: ${extra.join(', ')}`);
    }

    r = await call('GET', '/admin/admins', { query: { per_page: 100 } });
    check('GET /admin/admins', r.status === 200 && Array.isArray(r.json?.data), short(r));
    const admins = r.json?.data ?? [];
    console.log(`    عدد الأدمن: ${admins.length}`);

    const target = admins.find((a) => !a.is_super_admin);
    if (target) {
      r = await call('GET', `/admin/admins/${target.id}`);
      check('GET /admin/admins/{id}', r.status === 200 && r.json?.data?.stats, short(r));
    } else skip('GET /admin/admins/{id}', 'لا يوجد أدمن غير سوبر');

    r = await call('GET', '/admin/invitations', { query: { per_page: 100 } });
    check('GET /admin/invitations', r.status === 200 || r.status === 403, short(r));

    r = await call('GET', '/admin/audit-logs/actions');
    check('GET /admin/audit-logs/actions', r.status === 200 || r.status === 403, short(r));

    r = await call('GET', '/admin/audit-logs', { query: { per_page: 20 } });
    check('GET /admin/audit-logs', r.status === 200 || r.status === 403, short(r));
    const first = r.json?.data?.[0];
    if (first) {
      r = await call('GET', `/admin/audit-logs/${first.id}`);
      check('GET /admin/audit-logs/{id}', r.status === 200 && r.json?.data?.id === first.id, short(r));
    } else skip('GET /admin/audit-logs/{id}', 'السجل فارغ أو بلا صلاحية');

    r = await call('GET', '/admin/currencies', { query: { include_inactive: 1 } });
    check('GET /admin/currencies', r.status === 200 && Array.isArray(r.json?.data), short(r));
    const currencies = r.json?.data ?? [];
    console.log(`    العملات: ${currencies.map((c) => `${c.code}${c.is_active ? '' : '(موقوفة)'}`).join(', ')}`);
    check('USD موجودة ونشطة', currencies.some((c) => c.code === 'USD' && c.is_active), '');

    r = await call('GET', '/admin/exchange-rates');
    check('GET /admin/exchange-rates', r.status === 200 || r.status === 403, short(r));
    const rate = r.json?.data?.find((x) => x.currency !== 'USD' && x.usd_per_unit);

    // لا مسار لقائمة المساهمين: نأخذ معرّف مساهم من سجل التدقيق
    r = await call('GET', '/admin/audit-logs', { query: { entity_type: 'shareholder', per_page: 1 } });
    const shareholderId = r.json?.data?.[0]?.entity?.id;
    if (shareholderId) {
      r = await call('GET', `/admin/shareholders/${shareholderId}/invitations`);
      check('GET /admin/shareholders/{id}/invitations', r.status === 200 || r.status === 403, short(r));
    } else skip('GET /admin/shareholders/{id}/invitations', 'لا مساهم في سجل التدقيق');
    r = await call('GET', '/admin/shareholders/999999999/invitations');
    check('GET دعوات مساهم غير موجود ← 404', r.status === 404 || r.status === 403, short(r));

    console.log('\n== تعديلية ==');
    if (!MUTATE) {
      skip('دورة الدعوة وإيقاف/تفعيل الأدمن', 'ضع SMOKE_MUTATE=1 (تُنشئ بيانات حقيقية على الـ staging)');
    } else if (!me.is_super_admin) {
      skip('كل التعديلية', 'تحتاج سوبر أدمن');
    } else {
      const cat = (await call('GET', '/admin/permissions')).json?.data ?? [];
      const minimal = cat.find((p) => p.requires.length === 0)?.key;
      const email = `smoke+${Date.now()}@example.com`;
      r = await call('POST', '/admin/invitations', { body: { name: 'فحص آلي', email, permissions: minimal ? [minimal] : [] } });
      check('POST /admin/invitations', r.status === 201 && r.json?.data?.invite_url, short(r));
      const id = r.json?.data?.id;
      if (id) {
        r = await call('POST', `/admin/invitations/${id}/resend`);
        check('POST /admin/invitations/{id}/resend', r.status === 200, short(r));
        r = await call('POST', `/admin/invitations/${id}/cancel`);
        check('POST /admin/invitations/{id}/cancel', r.status === 200 && r.json?.data?.status === 'cancelled', short(r));
      }
      if (rate) {
        // السعر نفسه: يرد الخادم 200 بلا نسخة جديدة ولا أثر
        r = await call('PUT', `/admin/exchange-rates/${rate.currency}`, { body: { usd_per_unit: rate.usd_per_unit, version: rate.version } });
        check('PUT /admin/exchange-rates/{code} (بالسعر نفسه)', r.status === 200 && r.json?.data?.version === rate.version, short(r));
      } else skip('PUT /admin/exchange-rates/{code}', 'لا عملة لها سعر');
      skip('إرسال دعوة مساهم وإعادة إصدارها وإلغاؤها', 'ترسل واتساب حقيقيًا، جرّبها من الواجهة');
      if (CREATE_SH) {
        const phone = `+9639${String(Date.now()).slice(-8)}`;
        const body = { full_name: 'مساهم فحص آلي', phone, joined_at: new Date().toISOString().slice(0, 10), notes: 'smoke', capital: [{ currency: 'USD', amount: '1.00' }] };
        const key = `smoke-${Date.now()}`;
        const res = await fetch(`${API}/admin/shareholders`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': key }, body: JSON.stringify(body) });
        const j = await res.json().catch(() => null);
        check('POST /admin/shareholders', res.status === 201 && j?.data?.wallets?.length === 1, `[${res.status} ${j?.code ?? ''}]`);
        r = await call('POST', '/admin/shareholders', { body });
        check('POST /admin/shareholders بلا Idempotency-Key ← رفض', r.status >= 400, short(r));
      } else skip('POST /admin/shareholders', 'ضع SMOKE_CREATE_SHAREHOLDER=1 (مساهم لا يُحذف)');
      if (ADMIN_ID) {
        r = await call('POST', `/admin/admins/${ADMIN_ID}/suspend`);
        check('POST /admin/admins/{id}/suspend', r.status === 200 && r.json?.data?.is_active === false, short(r));
        r = await call('POST', `/admin/admins/${ADMIN_ID}/activate`);
        check('POST /admin/admins/{id}/activate', r.status === 200 && r.json?.data?.is_active === true, short(r));
      } else skip('suspend/activate', 'ضع SMOKE_ADMIN_ID');
    }

    r = await call('POST', '/admin/auth/logout');
    check('POST /admin/auth/logout', r.status === 200, short(r));
    r = await call('GET', '/admin/auth/me');
    check('التوكن بعد الخروج ← 401', r.status === 401, short(r));
  }
}

console.log(`\nالنتيجة: ${pass} نجح · ${fail} فشل · ${skipped} تخطّي`);
process.exit(fail ? 1 : 0);
