import type { ReactNode } from 'react';
import { AuthCardLayout, AuthSplitLayout } from '@/layouts/AuthLayout';

/** نص لوحة الهوية في شاشات دخول الأدمن (كما في التصاميم) */
export function AdminAuthSplit({ children }: { children: ReactNode }) {
  return (
    <AuthSplitLayout
      headline="أموال المساهمين بوضوح،"
      highlight="رقمًا رقمًا."
      description="رأس المال والأرباح والطلبات في مكان واحد، وكل عملية مسجّلة بمن نفّذها ومتى."
      footer="لوحة الإدارة · نسخة سطح المكتب"
    >
      {children}
    </AuthSplitLayout>
  );
}

export function AdminAuthCard({ children }: { children: ReactNode }) {
  return <AuthCardLayout>{children}</AuthCardLayout>;
}
