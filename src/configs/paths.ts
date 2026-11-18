// كل نظام له بادئة مسار خاصة فيه: /admin للأدمن، و/app للمساهم
export const PATHS = {
  admin: { base: '/admin', login: '/admin/login', home: '/admin/shareholders' },
  shareholder: { base: '/app', login: '/app/login', home: '/app/wallet' },
};
