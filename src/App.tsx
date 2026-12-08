import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './contexts/AuthProvider';
import { NotificationProvider } from './contexts/NotificationProvider';
import { ToastProvider } from './contexts/ToastProvider';
import { RequireAuth } from './components/auth/RequireAuth';
import { Layout } from './components/layout/Layout';
import { isSupabaseConfigured } from './lib/supabase';
import Home from './pages/Home';

// Every page except the home page loads on demand, so the first visit stays fast.
const Events = lazy(() => import('./pages/Events'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const Calendar = lazy(() => import('./pages/Calendar'));
const About = lazy(() => import('./pages/About'));
const Help = lazy(() => import('./pages/Help'));
const Legal = lazy(() => import('./pages/Legal'));
const NotFound = lazy(() => import('./pages/NotFound'));

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

const Tickets = lazy(() => import('./pages/account/Tickets'));
const Saved = lazy(() => import('./pages/account/Saved'));
const Notifications = lazy(() => import('./pages/account/Notifications'));
const Profile = lazy(() => import('./pages/account/Profile'));

const OrganiserDashboard = lazy(() => import('./pages/organiser/Dashboard'));
const EventForm = lazy(() => import('./pages/organiser/EventForm'));
const Attendees = lazy(() => import('./pages/organiser/Attendees'));

const AdminShell = lazy(() => import('./pages/admin/AdminShell'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminEvents = lazy(() => import('./pages/admin/Events'));
const AdminBroadcast = lazy(() => import('./pages/admin/Broadcast'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));

/** Shown instead of the app when the database settings are missing. */
function SetupNeeded() {
  const { t } = useTranslation();
  return (
    <main className="min-vh-100 d-flex align-items-center justify-content-center p-4 bg-navy">
      <div className="surface p-4 p-md-5 text-center" style={{ maxWidth: '34rem' }}>
        <img src="/images/laspo.jpg" alt="" width={72} height={72} className="rounded-circle mb-3" />
        <h1 className="h3">{t('errors.setup.title')}</h1>
        <p className="text-secondary mb-0">{t('errors.setup.text')}</p>
      </div>
    </main>
  );
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupNeeded />;

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <NotificationProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="events" element={<Events />} />
                <Route
                  path="events/new"
                  element={
                    <RequireAuth role="staff">
                      <EventForm />
                    </RequireAuth>
                  }
                />
                <Route path="events/:id" element={<EventDetail />} />
                <Route
                  path="events/:id/edit"
                  element={
                    <RequireAuth role="staff">
                      <EventForm />
                    </RequireAuth>
                  }
                />
                <Route
                  path="events/:id/attendees"
                  element={
                    <RequireAuth role="staff">
                      <Attendees />
                    </RequireAuth>
                  }
                />
                <Route path="calendar" element={<Calendar />} />
                <Route path="about" element={<About />} />
                <Route path="help" element={<Help />} />
                <Route path="terms" element={<Legal kind="terms" />} />
                <Route path="privacy" element={<Legal kind="privacy" />} />

                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />

                <Route
                  path="tickets"
                  element={
                    <RequireAuth>
                      <Tickets />
                    </RequireAuth>
                  }
                />
                <Route
                  path="saved"
                  element={
                    <RequireAuth>
                      <Saved />
                    </RequireAuth>
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <RequireAuth>
                      <Notifications />
                    </RequireAuth>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <RequireAuth>
                      <Profile />
                    </RequireAuth>
                  }
                />

                <Route
                  path="organiser"
                  element={
                    <RequireAuth role="staff">
                      <OrganiserDashboard />
                    </RequireAuth>
                  }
                />

                <Route
                  path="admin"
                  element={
                    <RequireAuth role="admin">
                      <AdminShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<AdminOverview />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="events" element={<AdminEvents />} />
                  <Route path="broadcast" element={<AdminBroadcast />} />
                  <Route path="settings" element={<AdminSettings />} />
                </Route>

                {/* Addresses used by the previous version of the site. */}
                <Route path="saved-events" element={<Navigate to="/saved" replace />} />
                <Route path="my-events" element={<Navigate to="/organiser" replace />} />
                <Route path="events/create" element={<Navigate to="/events/new" replace />} />
                <Route path="admin/dashboard" element={<Navigate to="/admin" replace />} />

                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </NotificationProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
