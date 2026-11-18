import { Alert, Button, EmptyState, Skeleton } from '@/design-system';

/**
 * قاعدة الواجهة: كل شاشة تجلب بيانات لها 4 حالات:
 * تحميل (skeleton) · فارغة (رسالة + إجراء) · خطأ (إعادة المحاولة) · بيانات.
 */
export function AsyncState({ isLoading, isError, isEmpty, onRetry, empty, children }) {
  if (isLoading) {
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
        title="تعذّر تحميل البيانات"
        action={onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>إعادة المحاولة</Button> : null}
      >
        تحقق من الاتصال ثم أعد المحاولة.
      </Alert>
    );
  }
  if (isEmpty) return <EmptyState {...empty} />;
  return children;
}
