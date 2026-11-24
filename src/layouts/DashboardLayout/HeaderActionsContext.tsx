import { createContext, useContext, useEffect, type ReactNode } from 'react';

type SetHeaderActions = (actions: ReactNode) => void;

export const HeaderActionsContext = createContext<SetHeaderActions | null>(null);

/**
 * يتيح لأي شاشة داخل DashboardLayout وضع إجراء رئيسي في الرأس (مثل زر «دعوة أدمن»).
 * يُرجع `true` إن كان الرأس متاحًا، و`false` إن رُسمت الشاشة خارج الإطار.
 */
export function useHeaderActions(actions: ReactNode): boolean {
  const setActions = useContext(HeaderActionsContext);
  useEffect(() => {
    if (!setActions) return undefined;
    setActions(actions);
    return () => setActions(null);
  }, [setActions, actions]);
  return setActions !== null;
}

export interface HeaderCrumb {
  label: string;
  href?: string;
}

export interface HeaderMeta {
  title: string;
  breadcrumb?: HeaderCrumb[];
}

type SetHeaderMeta = (meta: HeaderMeta | null) => void;

export const HeaderMetaContext = createContext<SetHeaderMeta | null>(null);

/**
 * يتيح لشاشة فرعية (مثل تفاصيل أدمن) تغيير عنوان الرأس ومسار الصفحة بدل عنوان عنصر القائمة.
 * مرّر null أثناء التحميل لإبقاء العنوان الافتراضي.
 */
export function useHeaderMeta(meta: HeaderMeta | null): void {
  const setMeta = useContext(HeaderMetaContext);
  const key = meta ? JSON.stringify(meta) : '';
  useEffect(() => {
    if (!setMeta) return undefined;
    setMeta(key ? (JSON.parse(key) as HeaderMeta) : null);
    return () => setMeta(null);
  }, [setMeta, key]);
}
