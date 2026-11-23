import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { PhoneInput } from './PhoneInput.tsx';

function Harness() {
  const [code, setCode] = useState('+963');
  const [value, setValue] = useState('');
  return (
    <>
      <PhoneInput
        id="p"
        label="الهاتف"
        countryCode={code}
        onCountryChange={(e) => setCode(e.target.value)}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <output data-testid="code">{code}</output>
    </>
  );
}

describe('PhoneInput', () => {
  it('يكشف الدولة من الرقم الدولي الملصوق ويحذف رمزها من الحقل', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('الهاتف'), { target: { value: '+961 3 123 456' } });
    expect(screen.getByTestId('code')).toHaveTextContent('+961');
    expect(screen.getByLabelText('الهاتف')).toHaveValue('3123456');
  });

  it('يقبل البادئة 00 كبديل عن +', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('الهاتف'), { target: { value: '00971501234567' } });
    expect(screen.getByTestId('code')).toHaveTextContent('+971');
    expect(screen.getByLabelText('الهاتف')).toHaveValue('501234567');
  });

  it('يختار الدولة من القائمة بالعلم والرمز', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /\+963/ }));
    const options = screen.getAllByRole('option');
    fireEvent.click(options.find((o) => o.textContent?.includes('+90'))!);
    expect(screen.getByTestId('code')).toHaveTextContent('+90');
  });
});
