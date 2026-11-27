import React, { useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AddToPlanModal } from './components/AddToPlanModal';
import { BottomNav } from './components/BottomNav';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AIPlanner } from './pages/AIPlanner';
import { AdminDashboard } from './pages/AdminDashboard';
import { BookingConfirmation } from './pages/BookingConfirmation';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { ExperienceDetails } from './pages/ExperienceDetails';
import { GroupPlan } from './pages/GroupPlan';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { MyActivities } from './pages/MyActivities';
import { Profile } from './pages/Profile';
import { SearchResults } from './pages/SearchResults';
import { Shortlist } from './pages/Shortlist';
import { Signup } from './pages/Signup';

const AuthShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const isSignup = pathname === '/signup';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)] transition-colors duration-150">
      <header className="w-full border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--text-ink)]">
              DISTRICT
            </span>
            <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
              Find your kind of fun.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  !isSignup
                    ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isSignup
                    ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                Sign up
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-ink)] text-[var(--text-ink)] flex items-center justify-center transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
      <ToastContainer />
    </div>
  );
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  const { showToast } = useApp();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!isAdmin) {
      showToast('Admin access required to view that page');
      navigate('/', { replace: true });
    }
  }, [isAdmin, navigate, showToast]);

  if (!isAdmin) return null;

  return (
    <>
      {children}
      <ToastContainer />
    </>
  );
};

const AppRoutes: React.FC = () => {
  const { pathname, navigate } = useRouter();
  const { isAuthenticated, isAdmin } = useAuth();

  // Redirect unauthenticated visitors directly to /login (unless already on /login or /signup)
  useEffect(() => {
    if (!isAuthenticated && pathname !== '/login' && pathname !== '/signup') {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, pathname, navigate]);

  // Redirect already signed-in users away from auth pages
  useEffect(() => {
    if (isAuthenticated && (pathname === '/login' || pathname === '/signup')) {
      navigate(isAdmin ? '/admin' : '/', { replace: true });
    }
  }, [isAuthenticated, isAdmin, pathname, navigate]);

  // Show Login / Sign Up first when not authenticated
  if (!isAuthenticated) {
    return (
      <AuthShell>
        {pathname === '/signup' ? <Signup /> : <Login />}
      </AuthShell>
    );
  }

  // Admin Console renders its own dedicated sidebar chrome
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <RequireAdmin>
        <AdminDashboard />
      </RequireAdmin>
    );
  }

  const renderPage = () => {
    if (pathname === '/' || pathname === '' || pathname === '/login' || pathname === '/signup') {
      return <Home />;
    }
    if (pathname === '/explore' || pathname === '/search') {
      return <SearchResults />;
    }
    if (pathname === '/planner') {
      return <AIPlanner />;
    }
    if (pathname.startsWith('/experience/')) {
      const id = decodeURIComponent(pathname.replace('/experience/', '').split('?')[0]);
      return <ExperienceDetails experienceId={id} />;
    }
    if (pathname === '/compare' || pathname === '/shortlist') {
      return <Shortlist />;
    }
    if (pathname === '/plans') {
      return <GroupPlan />;
    }
    if (pathname === '/cart') {
      return <Cart />;
    }
    if (pathname.startsWith('/checkout/')) {
      const id = decodeURIComponent(pathname.replace('/checkout/', '').split('?')[0]);
      return <Checkout experienceId={id} />;
    }
    if (pathname.startsWith('/confirmation/')) {
      const bookingId = decodeURIComponent(pathname.replace('/confirmation/', '').split('?')[0]);
      return <BookingConfirmation bookingId={bookingId} />;
    }
    if (pathname === '/activity') {
      return <MyActivities />;
    }
    if (pathname === '/profile') {
      return <Profile />;
    }
    return <Home />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-ink)] transition-colors duration-150">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <BottomNav />
      <AddToPlanModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <AuthProvider>
          <AppProvider>
            <AppRoutes />
          </AppProvider>
        </AuthProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
