import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OtpBoxes } from './OtpBoxes.tsx';

function Harness({ onComplete = () => undefined, invalid = false }: { onComplete?: (v: string) => void; invalid?: boolean }) {
  const [value, setValue] = useState('');
  return <OtpBoxes id="otp" label="رمز التحقق" value={value} onChange={setValue} onComplete={onComplete} invalid={invalid} />;
}

const box = (n: number) => screen.getByLabelText(`الخانة ${n} من 6`) as HTMLInputElement;

describe('OtpBoxes', () => {
  it('كتابة رقم تنقل التركيز للخانة التالية، والاكتمال يستدعي onComplete', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    '482915'.split('').forEach((d, i) => {
      fireEvent.change(box(i + 1), { target: { value: d } });
    });
    expect(box(1).value).toBe('4');
    expect(box(6).value).toBe('5');
    expect(onComplete).toHaveBeenCalledExactlyOnceWith('482915');
  });

  it('اللصق يوزّع الأرقام على الخانات ويقبل الأرقام العربية الهندية ويتجاهل غير الأرقام', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    fireEvent.paste(box(1), { clipboardData: { getData: () => '٤٨٢ 915' } });
    expect(Array.from({ length: 6 }, (_, i) => box(i + 1).value).join('')).toBe('482915');
    expect(onComplete).toHaveBeenCalledWith('482915');
  });

  it('Backspace على خانة فارغة يمسح الخانة السابقة وينقل التركيز لها', () => {
    render(<Harness />);
    fireEvent.paste(box(1), { clipboardData: { getData: () => '48' } });
    box(3).focus();
    fireEvent.keyDown(box(3), { key: 'Backspace' });
    expect(box(2).value).toBe('');
    expect(box(1).value).toBe('4');
    expect(document.activeElement).toBe(box(2));
  });

  it('حالة الخطأ تعلّم كل الخانات aria-invalid', () => {
    render(<Harness invalid />);
    expect(box(1)).toHaveAttribute('aria-invalid', 'true');
    expect(box(6)).toHaveAttribute('aria-invalid', 'true');
  });
});
