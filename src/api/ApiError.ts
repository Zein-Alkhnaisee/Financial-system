/** خطأ قادم من الـ API بالشكل الموحّد { message, code, errors? }، أو من الشبكة (status = 0) */
export class ApiError extends Error {
  readonly status: number;
  /** رمز ثابت بالإنجليزية يعتمد عليه الكود (مثل INVALID_CREDENTIALS) */
  readonly code: string;
  /** أخطاء الحقول (VALIDATION_ERROR). المفاتيح بصيغة capital.0.amount */
  readonly errors?: Record<string, string[]>;
  /** ثوانٍ قبل إعادة المحاولة (429) */
  readonly retryAfter?: number;
  /** يُرسل مع أي بلاغ خطأ لتتبعه في الخادم */
  readonly requestId?: string;

  constructor(init: { status: number; code: string; message: string; errors?: Record<string, string[]>; retryAfter?: number; requestId?: string }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.errors = init.errors;
    this.retryAfter = init.retryAfter;
    this.requestId = init.requestId;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
