import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, Outlet } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import '@/lib/theme';
import { UserDataProvider, useUserData } from '@/lib/UserDataContext';
// Auth pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
// App pages
import Onboarding from '@/pages/Onboarding';
import Home from '@/pages/Home';
import Practice from '@/pages/Practice';
import Progress from '@/pages/Progress';
import Profile from '@/pages/Profile';
import Completion from '@/pages/Completion';
import MusicPassport from '@/pages/MusicPassport';
import Settings from '@/pages/Settings';
import Communication from '@/pages/Communication';
import WeeklySummary from '@/pages/WeeklySummary';
import ParentDashboard from '@/pages/ParentDashboard';
import TeacherDashboard from '@/pages/TeacherDashboard';
import AdminHome from '@/pages/AdminHome';
import Landing from '@/pages/Landing';
import Parents from '@/pages/Parents';
import Teachers from '@/pages/Teachers';
import About from '@/pages/About';
import Faq from '@/pages/Faq';
import Contact from '@/pages/Contact';
import LegalPlaceholder from '@/pages/LegalPlaceholder';
import MainLayout from '@/components/MainLayout';

function RequireProfile() {
  const { loading, profile, isAdmin } = useUserData();
  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-purple/20 border-t-brand-purple rounded-full animate-spin"></div>
      </div>
    );
  }
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (!profile) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const { loading, isAdmin } = useUserData();
  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-purple/20 border-t-brand-purple rounded-full animate-spin"></div>
      </div>
    );
  }
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}

function RequireRole({ role }) {
  const { loading, profile } = useUserData();
  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-purple/20 border-t-brand-purple rounded-full animate-spin"></div>
      </div>
    );
  }
  if (!profile) return <Navigate to="/onboarding" replace />;
  const profileRole = profile.role || 'child';
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(profileRole)) {
    const dest = profileRole === 'parent' ? '/parent' : profileRole === 'teacher' ? '/teacher' : '/app';
    return <Navigate to={dest} replace />;
  }
  return <Outlet />;
}

// Public marketing front door. Logged-out visitors see the landing page;
// logged-in users are routed into the existing app (by role, via /app).
function PublicRoot() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/app" replace />;
  return <Landing />;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/" element={<PublicRoot />} />
      <Route path="/parents" element={<Parents />} />
      <Route path="/teachers" element={<Teachers />} />
      <Route path="/about" element={<About />} />
      <Route path="/faq" element={<Faq />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/privacy" element={<LegalPlaceholder title="Privacy" />} />
      <Route path="/terms" element={<LegalPlaceholder title="Terms" />} />

      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/completion" element={<Completion />} />
        <Route element={<UserDataProvider />}>
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminHome />} />
          </Route>
          <Route element={<RequireProfile />}>
            {/* Settings — accessible to all roles */}
            <Route element={<MainLayout />}>
              <Route path="/settings" element={<Settings />} />
            </Route>
            {/* Parent↔Teacher communication thread (per child) */}
            <Route path="/communication" element={<Communication />} />
            <Route element={<RequireRole role={['child', 'adult']} />}>
              <Route element={<MainLayout />}>
                <Route path="/practice" element={<Practice />} />
                <Route path="/app" element={<Home />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/passport" element={<MusicPassport />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
              <Route path="/weekly-summary" element={<WeeklySummary />} />
            </Route>
            <Route element={<RequireRole role="parent" />}>
              <Route path="/parent" element={<ParentDashboard />} />
              <Route path="/parent/weekly-summary/:childId" element={<WeeklySummary />} />
            </Route>
            <Route element={<RequireRole role="teacher" />}>
              <Route path="/teacher" element={<TeacherDashboard />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App