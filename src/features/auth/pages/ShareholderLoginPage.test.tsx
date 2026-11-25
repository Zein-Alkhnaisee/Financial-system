import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import { resetShareholderAuthMockState } from '../services/shareholderAuthService.ts';
import { ShareholderLoginPage } from './ShareholderLoginPage.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

function renderLogin(entry: string | { pathname: string; state?: unknown; search?: string } = '/app/login') {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/app/login" element={<ShareholderLoginPage />} />
        <Route path="/app/wallet" element={<p>shareholder-wallet</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const phoneField = () => screen.getByLabelText('رقم الهاتف');
const box = (n: number) => screen.getByLabelText(`الخانة ${n} من 6`);

async function reachOtpStep() {
  fireEvent.change(phoneField(), { target: { value: '933765210' } });
  fireEvent.click(screen.getByRole('button', { name: 'إرسال الرمز' }));
  await screen.findByRole('heading', { name: 'أدخل رمز التحقق' });
}

function enterCode(code: string) {
  fireEvent.paste(box(1), { clipboardData: { getData: () => code } });
}

describe('دخول المساهم بالهاتف و OTP', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    resetShareholderAuthMockState();
  });

  it('رقم قصير: رسالة تحقق بلا الانتقال لخطوة الرمز', () => {
    renderLogin();
    fireEvent.change(phoneField(), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'إرسال الرمز' }));
    expect(screen.getByText('أدخل رقم هاتف صالحًا')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'أدخل رمز التحقق' })).not.toBeInTheDocument();
  });

  it('رقم صالح: خطوة الرمز تعرض الرقم الدولي وعدّاد الإعادة وصلاحية 5 دقائق', async () => {
    renderLogin();
    await reachOtpStep();
    expect(screen.getByText('+963 933 765 210')).toBeInTheDocument();
    expect(screen.getByText('إعادة الإرسال بعد 1:00')).toBeInTheDocument();
    expect(screen.getByText('صالح 5 دقائق')).toBeInTheDocument();
    expect(box(1)).toHaveFocus();
  });

  it('رمز خاطئ: تنبيه بالمحاولات المتبقية، الخانات aria-invalid، وبلا دخول', async () => {
    renderLogin();
    await reachOtpStep();
    enterCode('000000');
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('الرمز غير صحيح')).toBeInTheDocument();
    expect(within(alert).getByText('تبقّت 4 محاولات قبل إيقاف الدخول مؤقتًا.')).toBeInTheDocument();
    expect(box(3)).toHaveAttribute('aria-invalid', 'true');
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('تعديل خانة بعد الخطأ يزيل حالة الخطأ، والرمز الصحيح يدخل إلى المحفظة', async () => {
    renderLogin();
    await reachOtpStep();
    enterCode('000000');
    await screen.findByRole('alert');
    fireEvent.change(box(6), { target: { value: '' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.change(box(6), { target: { value: '1' } });
    await waitFor(() => expect(screen.getByText('shareholder-wallet')).toBeInTheDocument());
    expect(useAuthStore.getState().role).toBe('shareholder');
  });

  it('استنفاد المحاولات يعيد لخطوة الرقم مع رسالة الإيقاف المؤقت', async () => {
    renderLogin();
    await reachOtpStep();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      enterCode('000000');
      if (attempt < 4) {
        await screen.findByRole('alert');
        fireEvent.change(box(6), { target: { value: '' } });
      }
    }
    expect(await screen.findByText('محاولات كثيرة')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument();
  });

  it('تغيير الرقم يرجع لخطوة الهاتف', async () => {
    renderLogin();
    await reachOtpStep();
    fireEvent.click(screen.getByRole('button', { name: 'تغيير الرقم' }));
    expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument();
  });

  it('التحويل بسبب انتهاء الجلسة يعرض تنبيه الـ 15 دقيقة', () => {
    renderLogin({ pathname: '/app/login', state: { notice: 'session-expired' } });
    expect(screen.getByText('انتهت جلستك')).toBeInTheDocument();
    expect(screen.getByText('مرّت 15 دقيقة دون نشاط. سجّلنا خروجك لحماية حسابك.')).toBeInTheDocument();
  });

  it('?reason=session-expired يعاين الحالة في وضع المحاكاة', () => {
    renderLogin('/app/login?reason=session-expired');
    expect(screen.getByText('انتهت جلستك')).toBeInTheDocument();
  });

  it('المسجّل دخوله أصلًا كمساهم يُحوَّل للمحفظة', () => {
    useAuthStore.getState().login({ token: 't', role: 'shareholder', user: { name: 'رنا' } });
    renderLogin();
    expect(screen.getByText('shareholder-wallet')).toBeInTheDocument();
  });
});
