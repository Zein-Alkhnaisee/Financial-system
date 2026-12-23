/**
 * رمز العملة. الثلاث الأساسية معروفة، وللشركة إضافة أي رمز آخر (مثل TRY و SYP) من الإعدادات.
 * الذهب بالغرام. العملة جزء من البيانات وليست تسمية للعرض فقط
 */
export type Currency = 'USD' | 'EUR' | 'GOLD' | (string & {});

/** المبلغ نص بخانتين كما يرجع من الـ API (مثل "1500.50")، ولا يتحول إلى number أبدًا */
export interface Money {
  currency: Currency;
  amount: string;
}
