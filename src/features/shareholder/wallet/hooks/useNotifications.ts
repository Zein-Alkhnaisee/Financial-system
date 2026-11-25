import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAllNotificationsRead } from '../services/walletService.ts';

const KEY = ['shareholder', 'notifications'] as const;

export function useNotifications() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: getNotifications });
  const markAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) });
  const items = query.data ?? [];
  return { items, unread: items.filter((n) => !n.read).length, markAllRead: () => markAll.mutate() };
}
