import { EmptyState } from '@/ui';

export function ComingSoon({ title, task }) {
  return <EmptyState title={title} description={`هذه الشاشة قيد البناء (${task}).`} />;
}
