import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Permission } from '@/configs/permissions';
import { PermissionPicker } from '../components/PermissionPicker.tsx';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: false } }));

const item = (key: string, name: string, requires: string[] = []) => ({ key, name, name_ar: name, group: 'مجموعة الخادم', group_ar: 'مجموعة الخادم', requires });

function Host() {
  const [value, setValue] = useState<Permission[]>([]);
  return <PermissionPicker idPrefix="p" value={value} onChange={setValue} />;
}

describe('كتالوج الصلاحيات من الخادم', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('يعرض صلاحيات الخادم ويضيف ما تتطلبه', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: [item('a.view', 'عرض أ'), item('a.edit', 'تعديل أ', ['a.view']), item('a.approve', 'اعتماد أ', ['a.edit'])] })));
    render(<QueryClientProvider client={new QueryClient()}><Host /></QueryClientProvider>);
    fireEvent.click(await screen.findByLabelText(/اعتماد أ/));
    expect((screen.getByLabelText(/عرض أ/) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText(/تعديل أ/) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText('مجموعة الخادم')).toBeTruthy();
  });

  it('يبقى على القائمة المحلية إن رفض الخادم القراءة', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code: 'FORBIDDEN' }, { status: 403 })));
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Host /></QueryClientProvider>);
    expect(await screen.findByLabelText('عرض المساهمين')).toBeTruthy();
  });
});
