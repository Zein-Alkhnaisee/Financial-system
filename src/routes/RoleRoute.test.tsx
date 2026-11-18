import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RoleRoute } from './RoleRoute.tsx';
import { useAuthStore } from '@/store/authStore';

function renderAdminArea(auth) {
  useAuthStore.setState({ token: null, role: null, user: null, permissions: [], ...auth });
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin/login" element={<p>admin-login</p>} />
        <Route path="/app/wallet" element={<p>shareholder-home</p>} />
        <Route path="/admin" element={<RoleRoute role="admin" loginPath="/admin/login" />}>
          <Route index element={<p>admin-home</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('RoleRoute', () => {
  afterEach(() => useAuthStore.getState().logout());

  it('بدون توكن يوجّه لدخول الأدمن', () => {
    renderAdminArea({});
    expect(screen.getByText('admin-login')).toBeInTheDocument();
  });
  it('المساهم لا يدخل شاشات الأدمن ويرجع لمحفظته', () => {
    renderAdminArea({ token: 't', role: 'shareholder' });
    expect(screen.getByText('shareholder-home')).toBeInTheDocument();
  });
  it('الأدمن يدخل شاشاته', () => {
    renderAdminArea({ token: 't', role: 'admin' });
    expect(screen.getByText('admin-home')).toBeInTheDocument();
  });
});
