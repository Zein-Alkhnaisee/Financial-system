import { Alert } from '@/design-system';
import { useOnline } from '@/hooks/useOnline';

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <Alert tone="danger">
      لا يوجد اتصال بالإنترنت. العمليات المالية موقوفة حتى يعود الاتصال.
    </Alert>
  );
}
