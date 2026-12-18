import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/services/auth/AuthContext';

export function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAdmin } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="bh-container py-12">
        <div className="flex flex-col gap-4 max-w-md mx-auto">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { isLoading, isSuperAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="py-8">
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

export function ProtectedStudentRoute({ children }: { children: ReactNode }) {
  const { isLoading, isStudent } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="bh-container py-12">
        <div className="flex flex-col gap-4 max-w-lg mx-auto">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!isStudent) {
    return <Navigate to="/student/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <>{children}</>;
}
