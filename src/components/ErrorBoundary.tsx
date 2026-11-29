import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button } from '@/ui';

interface FallbackProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

function ErrorFallbackView({
  title = 'حدث خطأ غير متوقع',
  description = 'لم نتمكّن من عرض هذه الشاشة حاليًا. يمكنك إعادة المحاولة أو تحديث الصفحة، ولن تتأثر بياناتك.',
  onRetry,
}: FallbackProps) {
  return (
    <div className="flex min-h-full items-center justify-center bg-bg p-4 sm:p-6">
      <section
        role="alert"
        className="flex w-full max-w-md flex-col items-center gap-4 rounded-md border border-border bg-surface p-6 text-center shadow-card animate-page-in sm:p-8"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger"
        >
          <AlertTriangle size={26} strokeWidth={1.75} />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 text-lg/7 font-semibold text-heading">{title}</h1>
          <p className="m-0 text-sm/5.5 text-text-muted">{description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {onRetry && (
            <Button variant="primary" onClick={onRetry} className="gap-1.5">
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
              إعادة المحاولة
            </Button>
          )}
          <Button
            variant={onRetry ? 'secondary' : 'primary'}
            onClick={() => window.location.reload()}
            className="gap-1.5"
          >
            <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
            تحديث الصفحة
          </Button>
        </div>
      </section>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** حاجز أخطاء عام يلتقط أخطاء React غير المتوقعة ويعرض شاشة عربية بهوية النظام */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* يمكن ربط خدمة تتبّع الأخطاء (مثل Sentry) هنا عند الإطلاق */
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallbackView onRetry={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}

/** شاشة خطأ مخصّصة لمسارات React Router (بما فيها فشل تحميل الـ lazy chunks) */
export function RouteErrorPage() {
  const error = useRouteError();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <ErrorFallbackView
      title={isNotFound ? 'الصفحة غير موجودة' : 'تعذّر تحميل الشاشة'}
      description={
        isNotFound
          ? 'الرابط الذي طلبته غير متاح أو تم نقله. يمكنك العودة أو تحديث الصفحة.'
          : 'حدث خطأ أثناء تحميل هذه الصفحة. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.'
      }
    />
  );
}
