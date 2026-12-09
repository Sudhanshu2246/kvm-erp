import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/hooks';
import { UserRole } from '@/types';
import { ROLE_HOME_ROUTE } from '@/utils/constants';
import { AppShell } from '@/components/layout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { LoginPage } from '@/pages/auth/LoginPage';
import { AdminDashboardPage } from '@/pages/dashboard/AdminDashboardPage';
import { AccountantDashboardPage } from '@/pages/dashboard/AccountantDashboardPage';
import { AcademicsPage } from '@/pages/academics/AcademicsPage';
import { StudentsPage } from '@/pages/students/StudentsPage';
import { StudentDetailPage } from '@/pages/students/StudentDetailPage';
import { TeachersPage } from '@/pages/teachers/TeachersPage';
import { TeacherDetailPage } from '@/pages/teachers/TeacherDetailPage';
import { FeesPage } from '@/pages/fees/FeesPage';
import { SalaryPage } from '@/pages/salary/SalaryPage';
import { TimetablePage } from '@/pages/timetable/TimetablePage';
import { LeavePage } from '@/pages/leave/LeavePage';
import { EventsPage } from '@/pages/events/EventsPage';
import { AccountsPage } from '@/pages/accounts/AccountsPage';
import { UsersPage } from '@/pages/users/UsersPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { TeacherDashboardPage } from '@/pages/teacher-portal/TeacherDashboardPage';
import { TeacherSchedulePage } from '@/pages/teacher-portal/TeacherSchedulePage';
import { TeacherLeavePage } from '@/pages/teacher-portal/TeacherLeavePage';
import { TeacherPayslipsPage } from '@/pages/teacher-portal/TeacherPayslipsPage';
import { TeacherProfilePage } from '@/pages/teacher-portal/TeacherProfilePage';
import { TasksPage } from '@/pages/tasks/TasksPage';
import { StaffTasksPage } from '@/pages/tasks/StaffTasksPage';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME_ROUTE[user.role]} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route
            element={<RoleRoute allowedRoles={[UserRole.SUPER_ADMIN]} />}
          >
            <Route path="/staff-tasks" element={<StaffTasksPage />} />
          </Route>

          <Route
            element={
              <RoleRoute
                allowedRoles={[UserRole.MANAGER, UserRole.ACCOUNTANT]}
              />
            }
          >
            <Route path="/tasks" element={<TasksPage />} />
          </Route>

          <Route
            element={
              <RoleRoute
                allowedRoles={[UserRole.SUPER_ADMIN, UserRole.MANAGER]}
              />
            }
          >
            <Route path="/dashboard" element={<AdminDashboardPage />} />
            <Route path="/academics" element={<AcademicsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route
            element={
              <RoleRoute
                allowedRoles={[
                  UserRole.SUPER_ADMIN,
                  UserRole.MANAGER,
                  UserRole.ACCOUNTANT,
                ]}
              />
            }
          >
            <Route
              path="/accounts/dashboard"
              element={<AccountantDashboardPage />}
            />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:id" element={<StudentDetailPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/teachers/:id" element={<TeacherDetailPage />} />
            <Route path="/salary" element={<SalaryPage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/leave" element={<LeavePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[UserRole.TEACHER]} />}>
            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
            <Route path="/teacher/tasks" element={<TasksPage />} />
            <Route path="/teacher/schedule" element={<TeacherSchedulePage />} />
            <Route path="/teacher/leave" element={<TeacherLeavePage />} />
            <Route path="/teacher/events" element={<EventsPage />} />
            <Route path="/teacher/payslips" element={<TeacherPayslipsPage />} />
            <Route path="/teacher/profile" element={<TeacherProfilePage />} />
          </Route>

          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
