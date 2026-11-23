import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePagination } from '@/hooks/usePagination';
import { Pagination } from './Pagination.tsx';

function DemoList({ count }: { count: number }) {
  const items = Array.from({ length: count }, (_, i) => `عنصر-${i + 1}`);
  const pager = usePagination(items, { initialPerPage: 5 });
  return (
    <div>
      <ul>
        {pager.pageItems.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <Pagination
        page={pager.page}
        lastPage={pager.lastPage}
        perPage={pager.perPage}
        total={pager.total}
        pageSizeOptions={[5, 10]}
        onChange={pager.setPage}
        onPerPageChange={pager.setPerPage}
      />
    </div>
  );
}

describe('Pagination + usePagination', () => {
  it('ينقل بين الصفحات ويغيّر عدد العناصر في الصفحة ويعيد ضبط الصفحة عند تقلّص البيانات', () => {
    const { rerender } = render(<DemoList count={12} />);

    expect(screen.getByText('عنصر-1')).toBeInTheDocument();
    expect(screen.queryByText('عنصر-6')).toBeNull();
    expect(screen.getByText('1–5')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));
    expect(screen.getByText('عنصر-6')).toBeInTheDocument();
    expect(screen.getByText('6–10')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'صفحة 3' }));
    expect(screen.getByText('عنصر-11')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'التالي' })).toBeDisabled();

    // عند حذف عناصر بحيث تصبح البيانات صفحة واحدة فقط، يعود تلقائيًا لصفحة 1
    rerender(<DemoList count={3} />);
    expect(screen.getByText('عنصر-1')).toBeInTheDocument();
    expect(screen.getByText('1–3')).toBeInTheDocument();

    // تغيير عدد العناصر لكل صفحة
    rerender(<DemoList count={12} />);
    fireEvent.change(screen.getByLabelText('عدد العناصر في الصفحة'), { target: { value: '10' } });
    expect(screen.getByText('عنصر-10')).toBeInTheDocument();
    expect(screen.getByText('1–10')).toBeInTheDocument();
  });
});
