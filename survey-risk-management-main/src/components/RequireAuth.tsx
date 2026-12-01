import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Spinner } from '../components/Spinner';
import type { UserRole } from '../shared';

function homeOf(role: UserRole | undefined): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'UR') return '/admin/surveys';
  return '/surveys';
}

export function RequireAuth({ role, children }: { role?: UserRole | UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Memeriksa sesi..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && !(Array.isArray(role) ? role : [role]).includes(user.role)) {
    return <Navigate to={homeOf(user.role)} replace />;
  }

  return <>{children}</>;
}
