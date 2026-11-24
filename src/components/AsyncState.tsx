import type { ReactNode } from 'react';
import { Alert, Button, EmptyState, Skeleton } from '@/ui';

interface AsyncStateProps {
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  onRetry?: () => void;
  empty?: Record<string, unknown>;
  loadingFallback?: ReactNode;
  errorTitle?: ReactNode;
  errorMessage?: ReactNode;
  children?: ReactNode;
}

/**
 * قاعدة الواجهة: كل شاشة تجلب بيانات لها 4 حالات:
 * تحميل (skeleton) · فارغة (رسالة + إجراء) · خطأ (إعادة المحاولة) · بيانات.
 */
/** الخصائص الاختيارية (loadingFallback, errorTitle, errorMessage) لشاشات تحتاج هيكل تحميل أو نص خطأ خاصًا بها */
export function AsyncState({
  isLoading,
  isError,
  isEmpty,
  onRetry,
  empty,
  loadingFallback,
  errorTitle,
  errorMessage,
  children,
}: AsyncStateProps) {
  if (isLoading) {
    if (loadingFallback) return loadingFallback;
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton height={40} />
        <Skeleton height={40} />
        <Skeleton height={40} />
      </div>
    );
  }
  if (isError) {
    return (
      <Alert
        tone="danger"
        title={errorTitle ?? 'تعذّر تحميل البيانات'}
        action={onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>إعادة المحاولة</Button> : null}
      >
        {errorMessage ?? 'تحقق من الاتصال ثم أعد المحاولة.'}
      </Alert>
    );
  }
  if (isEmpty) return <EmptyState {...empty} />;
  return children;
}
