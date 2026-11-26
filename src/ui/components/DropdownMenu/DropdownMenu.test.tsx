import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './DropdownMenu.tsx';

describe('DropdownMenu', () => {
  it('renders menu in document.body portal outside overflow containers and triggers item selection', () => {
    const onView = vi.fn();
    const onRowClick = vi.fn();

    render(
      <div data-testid="table-wrap" className="overflow-x-auto" onClick={onRowClick}>
        <DropdownMenu
          label="إجراءات رنا الحسن"
          items={[
            { key: 'view', label: 'عرض الملف', onSelect: onView },
            { key: 'suspend', label: 'إيقاف المساهم', tone: 'danger', onSelect: vi.fn() },
          ]}
        />
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'إجراءات رنا الحسن' });
    fireEvent.click(trigger);

    const menu = screen.getByRole('menu');
    // القائمة مرسومة في document.body وليست داخل حاوية الجدول المقصوصة
    expect(menu.parentElement).toBe(document.body);
    expect(screen.getByTestId('table-wrap').contains(menu)).toBe(false);
    expect(menu.style.position).toBe('fixed');

    fireEvent.click(screen.getByRole('menuitem', { name: 'عرض الملف' }));
    expect(onView).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes on outside mousedown and on Escape key', () => {
    render(
      <div>
        <button type="button">خارج القائمة</button>
        <DropdownMenu
          label="خيارات"
          items={[{ key: 'a', label: 'إجراء أول', onSelect: vi.fn() }]}
        />
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'خيارات' });
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeTruthy();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'خارج القائمة' }));
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
