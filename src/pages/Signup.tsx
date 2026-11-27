import React, { useState } from 'react';
import { Check, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

export const Signup: React.FC = () => {
  const { signup } = useAuth();
  const { showToast } = useApp();
  const { navigate } = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const checks = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains a number', met: /\d/.test(password) },
    { label: 'Contains an uppercase letter', met: /[A-Z]/.test(password) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!checks.every((c) => c.met)) {
      setError('Please satisfy all password requirements below.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const result = await signup({ name, email, phone, password });
    setLoading(false);

    if (!result.ok || !result.user) {
      setError(result.error ?? 'Could not create account.');
      return;
    }

    showToast(`Account created — welcome, ${result.user.name.split(' ')[0]}!`);
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <p className="text-xs font-medium text-[var(--text-muted)]">Join DISTRICT</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Save favourite experiences, build group plans, and keep your bookings in one place.
          </p>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="signup-name"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kabir Malhotra"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)]"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="signup-email"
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
              <label
                htmlFor="signup-phone"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Phone number <span className="font-normal text-[var(--text-faint)]">(optional)</span>
              </label>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98100 00000"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)]"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

              <ul className="mt-2.5 space-y-1">
                {checks.map((item) => (
                  <li
                    key={item.label}
                    className={`flex items-center gap-1.5 text-xs ${
                      item.met ? 'text-[var(--positive)] font-medium' : 'text-[var(--text-faint)]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label
                htmlFor="signup-confirm"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Confirm password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] focus:bg-[var(--bg-surface)]"
              />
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
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create account</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-subtle)] text-center text-sm text-[var(--text-muted)]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="font-semibold text-[var(--text-ink)] hover:text-[var(--accent)] underline underline-offset-4 cursor-pointer"
            >
              Log in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
