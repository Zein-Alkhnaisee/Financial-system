import { usePermissionCatalog } from '../hooks/usePermissionCatalog.ts';

export const usePermissionLabel = () => usePermissionCatalog().labelOf;
