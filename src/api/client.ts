import { env } from '@/configs/env';
import { getCurrentLanguage } from '@/i18n';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useAuthStore } from '@/store/authStore';
import { ApiError } from './ApiError.ts';

export interface ApiPageMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  meta?: ApiPageMeta;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  /** false للمسارات العامة (دخول، استعادة، دعوات). الافتراضي true: يُرسل Bearer ويُعالج 401 مركزيًا */
  auth?: boolean;
  /** توكن صريح لجلسة لم تُحفظ في المتجر (مثل إلغاء دخول مرفوض) */
  token?: string;
  /** للعمليات المالية */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/** الجذر الافتراضي /api/v1 (يمرّره خادم التطوير إلى الـ staging لتفادي CORS). غيّره بـ VITE_API_URL */
function baseUrl(): string {
  return (env.apiUrl || '/api/v1').replace(/\/+$/, '');
}

function buildUrl(path: string, query: RequestOptions['query']): string {
  const url = `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const qs = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `${url}?${s}` : url;
}

/** 401 على طلب محمي: الجلسة انتهت أو أُلغيت. نمسحها محليًا ونحوّل لشاشة انتهاء الجلسة مرة واحدة */
function handleUnauthorized() {
  const { token, permissions, logout } = useAuthStore.getState();
  if (!token) return;
  logout();
  const platform = permissions?.includes(PERM.platformCompaniesView);
  window.location.hash = `#${platform ? PATHS.platform.sessionExpired : PATHS.admin.sessionExpired}`;
}

/**
 * طلب موحّد للـ API: يضيف التوكن، يفك الغلاف { data, message, meta }، ويحوّل أي خطأ إلى ApiError.
 * التوكن يبقى في الذاكرة فقط (useAuthStore) ولا يُخزَّن.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { method = 'GET', body, query, auth = true, idempotencyKey, signal } = options;
  // بدونها يرسل المتصفح لغته هو، فتأتي رسائل الخادم بلغة غير لغة الواجهة
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': getCurrentLanguage() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  if (auth) {
    const token = options.token ?? useAuthStore.getState().token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
  } catch (cause) {
    if ((cause as { name?: string })?.name === 'AbortError') throw cause;
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'تعذّر الاتصال بالخادم. تحقق من الاتصال وحاول مرة أخرى.' });
  }

  const requestId = response.headers.get('X-Request-Id') ?? undefined;
  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const err = (payload ?? {}) as { message?: string; code?: string; errors?: Record<string, string[]> };
    const retry = Number(response.headers.get('Retry-After'));
    const error = new ApiError({
      status: response.status,
      code: err.code ?? (response.status === 401 ? 'UNAUTHENTICATED' : 'SERVER_ERROR'),
      message: err.message ?? 'حدث خطأ غير متوقع. حاول مرة أخرى.',
      errors: err.errors,
      retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
      requestId,
      body: payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : undefined,
    });
    if (auth && !options.token && response.status === 401) handleUnauthorized();
    throw error;
  }

  const body2 = (payload ?? {}) as { data?: T; message?: string; meta?: ApiPageMeta };
  return { data: body2.data as T, message: body2.message, meta: body2.meta };
}
