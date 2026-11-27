import React, { useState } from 'react';
import { Check, ChevronDown, Copy, Eye, EyeOff, KeyRound, Loader2, LogIn } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useApp();
  const { navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTestAccounts, setShowTestAccounts] = useState(false);
  const [copiedRole, setCopiedRole] = useState<'user' | 'admin' | null>(null);

  // Forgot password UI state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Please enter your password (at least 6 characters).');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (!result.ok || !result.user) {
      setError(result.error ?? 'Unable to sign in. Please try again.');
      return;
    }

    showToast(`Welcome back, ${result.user.name.split(' ')[0]}`);

    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');

    if (result.user.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (redirect && redirect.startsWith('/') && !redirect.startsWith('/admin')) {
      navigate(redirect, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setResetError('Enter a valid email address.');
      return;
    }
    setResetSent(true);
  };

  const handleCopyCredentials = async (role: 'user' | 'admin', credEmail: string, credPass: string) => {
    try {
      await navigator.clipboard.writeText(`Email: ${credEmail}\nPassword: ${credPass}`);
      setCopiedRole(role);
      showToast(`Copied ${role === 'admin' ? 'Admin' : 'User'} credentials`);
      window.setTimeout(() => setCopiedRole(null), 2000);
    } catch {
      showToast('Could not copy automatically — use the fill button instead.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* District Branding + Welcome Back Heading */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white font-display font-bold text-base flex items-center justify-center"
            >
              D
            </span>
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--text-ink)]">
              DISTRICT
            </span>
          </div>
          <h1 className="pt-1 font-display text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Sign in to discover events, compare outings, and manage your plans.
          </p>
        </div>

        {/* Sign In Card */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[var(--text-ink)]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setResetError('');
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-[var(--danger)] bg-[var(--danger)]/10 px-3.5 py-2.5 rounded-xl"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors disabled:opacity-65 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] text-center text-sm text-[var(--text-muted)]">
            Don’t have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="font-semibold text-[var(--text-ink)] hover:text-[var(--accent)] underline underline-offset-4 cursor-pointer"
            >
              Create account / Sign Up
            </button>
          </div>
        </div>

        {/* Expandable Test Accounts Section */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTestAccounts((prev) => !prev)}
            aria-expanded={showTestAccounts}
            className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Test Accounts</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                showTestAccounts ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showTestAccounts && (
            <div className="px-5 pb-5 pt-2 border-t border-[var(--border-subtle)] space-y-4 text-xs">
              {/* User Account */}
              <div className="space-y-2 pt-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-ink)]">User Account</p>
                    <p className="mt-0.5 font-mono text-[var(--text-muted)] break-all">
                      Email: user@district.local
                    </p>
                    <p className="font-mono text-[var(--text-muted)]">Password: User123!</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCredentials('user', 'user@district.local', 'User123!')}
                    aria-label="Copy User Account credentials"
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-[var(--text-muted)] hover:text-[var(--text-ink)] shrink-0 cursor-pointer"
                  >
                    {copiedRole === 'user' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--positive)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('user@district.local');
                    setPassword('User123!');
                    setError('');
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--text-ink)] font-semibold transition-colors cursor-pointer"
                >
                  Use User Account
                </button>
              </div>

              {/* Admin Account */}
              <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-ink)]">Admin Account</p>
                    <p className="mt-0.5 font-mono text-[var(--text-muted)] break-all">
                      Email: admin@district.local
                    </p>
                    <p className="font-mono text-[var(--text-muted)]">
                      Password: DistrictAdmin123!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyCredentials('admin', 'admin@district.local', 'DistrictAdmin123!')
                    }
                    aria-label="Copy Admin Account credentials"
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-[var(--text-muted)] hover:text-[var(--text-ink)] shrink-0 cursor-pointer"
                  >
                    {copiedRole === 'admin' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--positive)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@district.local');
                    setPassword('DistrictAdmin123!');
                    setError('');
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-[var(--text-ink)] font-semibold transition-colors cursor-pointer"
                >
                  Use Admin Account
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        subtitle="Enter the email associated with your account."
      >
        {resetSent ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-body)] leading-relaxed">
              If an account exists for <span className="font-semibold">{resetEmail}</span>, password
              recovery instructions have been sent. You can return to sign in or register a new
              account anytime.
            </p>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
            >
              Return to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Account email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
              {resetError && <p className="mt-1.5 text-xs text-[var(--danger)]">{resetError}</p>}
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Send reset link
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
