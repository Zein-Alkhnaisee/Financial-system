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
