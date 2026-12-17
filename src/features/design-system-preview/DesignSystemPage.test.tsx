import { render, screen } from '@testing-library/react';
import { DesignSystemPage } from './DesignSystemPage.tsx';

describe('DesignSystemPage', () => {
  it('يرسم كل المكوّنات بدون أخطاء ويعرض المبالغ بفاصلة وخانتين', () => {
    render(<DesignSystemPage />);
    expect(screen.getAllByText('12,450.75').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'إضافة مساهم' })).toBeInTheDocument();
  });
});
