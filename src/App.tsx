import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  ProtectedAdminRoute,
  ProtectedStudentRoute,
  RequireSuperAdmin,
} from '@/components/auth/RouteGuards';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Skeleton } from '@/components/ui/Skeleton';
import { ToastProvider } from '@/components/ui/Toast';
import { LanguageProvider } from '@/i18n';
import { AboutPage } from '@/pages/public/AboutPage';
import { CalendarPage } from '@/pages/public/CalendarPage';
import { HomePage } from '@/pages/public/HomePage';
import { SearchPage } from '@/pages/public/SearchPage';
import { SubjectDetailPage } from '@/pages/public/SubjectDetailPage';
import { StudentLoginPage } from '@/pages/student/StudentLoginPage';
import { StudentProfilePage } from '@/pages/student/StudentProfilePage';
import { StudentResetPasswordPage } from '@/pages/student/StudentResetPasswordPage';
import { AuthProvider } from '@/services/auth/AuthContext';

const StudyReaderPage = lazy(() =>
  import('@/pages/public/StudyReaderPage').then((m) => ({ default: m.StudyReaderPage })),
);
const HtmlViewerPage = lazy(() =>
  import('@/pages/public/HtmlViewerPage').then((m) => ({ default: m.HtmlViewerPage })),
);
const AnnouncementsPage = lazy(() =>
  import('@/pages/public/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })),
);
const AnnouncementDetailPage = lazy(() =>
  import('@/pages/public/AnnouncementDetailPage').then((m) => ({
    default: m.AnnouncementDetailPage,
  })),
);
const MyNotesPage = lazy(() =>
  import('@/pages/student/MyNotesPage').then((m) => ({ default: m.MyNotesPage })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })),
);
const AdminSubjectsPage = lazy(() =>
  import('@/pages/admin/AdminSubjectsPage').then((m) => ({ default: m.AdminSubjectsPage })),
);
const AdminResourcesPage = lazy(() =>
  import('@/pages/admin/AdminResourcesPage').then((m) => ({ default: m.AdminResourcesPage })),
);
const AdminExamsPage = lazy(() =>
  import('@/pages/admin/AdminExamsPage').then((m) => ({ default: m.AdminExamsPage })),
);
const AdminAnnouncementsPage = lazy(() =>
  import('@/pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);

function RouteLoader() {
  return (
    <div className="flex flex-col gap-4 py-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-64 w-full rounded-[var(--radius-xl)]" />
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Student Portal */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <HomePage />
            </PublicLayout>
          }
        />
        <Route
          path="/subjects/:subjectId"
          element={
            <PublicLayout>
              <SubjectDetailPage />
            </PublicLayout>
          }
        />
        <Route
          path="/resources/:resourceId"
          element={
            <PublicLayout>
              <StudyReaderPage />
            </PublicLayout>
          }
        />
        <Route path="/resources/:resourceId/view" element={<HtmlViewerPage />} />
        <Route
          path="/announcements"
          element={
            <PublicLayout>
              <AnnouncementsPage />
            </PublicLayout>
          }
        />
        <Route
          path="/announcements/:announcementId"
          element={
            <PublicLayout>
              <AnnouncementDetailPage />
            </PublicLayout>
          }
        />
        <Route
          path="/calendar"
          element={
            <PublicLayout>
              <CalendarPage />
            </PublicLayout>
          }
        />
        <Route
          path="/search"
          element={
            <PublicLayout>
              <SearchPage />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout>
              <AboutPage />
            </PublicLayout>
          }
        />

        {/* Student Authentication & Personal Study Workspace */}
        <Route
          path="/student/login"
          element={
            <PublicLayout>
              <StudentLoginPage />
            </PublicLayout>
          }
        />
        <Route
          path="/student/reset-password"
          element={
            <PublicLayout>
              <StudentResetPasswordPage />
            </PublicLayout>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedStudentRoute>
              <PublicLayout>
                <StudentProfilePage />
              </PublicLayout>
            </ProtectedStudentRoute>
          }
        />
        <Route
          path="/my-notes"
          element={
            <ProtectedStudentRoute>
              <PublicLayout>
                <MyNotesPage />
              </PublicLayout>
            </ProtectedStudentRoute>
          }
        />

        {/* Admin Authentication */}
        <Route
          path="/admin/login"
          element={
            <PublicLayout>
              <AdminLoginPage />
            </PublicLayout>
          }
        />

        {/* Protected Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminLayout>
                <AdminOverviewPage />
              </AdminLayout>
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/subjects"
          element={
            <ProtectedAdminRoute>
              <AdminLayout>
                <AdminSubjectsPage />
              </AdminLayout>
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/resources"
          element={
            <ProtectedAdminRoute>
              <AdminLayout>
                <AdminResourcesPage />
              </AdminLayout>
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/exams"
          element={
            <ProtectedAdminRoute>
              <AdminLayout>
                <AdminExamsPage />
              </AdminLayout>
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/announcements"
          element={
            <ProtectedAdminRoute>
              <AdminLayout>
                <AdminAnnouncementsPage />
              </AdminLayout>
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedAdminRoute>
              <RequireSuperAdmin>
                <AdminLayout>
                  <AdminUsersPage />
                </AdminLayout>
              </RequireSuperAdmin>
            </ProtectedAdminRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}

export default App;
