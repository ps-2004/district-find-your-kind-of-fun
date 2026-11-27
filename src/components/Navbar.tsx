import React from 'react';
import { LogIn, Moon, Shield, ShoppingBag, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';

export const Navbar: React.FC = () => {
  const { pathname, navigate } = useRouter();
  const { compareIds, cart } = useApp();
  const { currentUser, isAuthenticated, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { label: 'Discover', path: '/' },
    { label: 'Explore', path: '/explore' },
    { label: 'AI Planner', path: '/planner' },
    {
      label: compareIds.length > 0 ? `Compare (${compareIds.length})` : 'Compare',
      path: '/compare',
    },
    { label: 'Plans', path: '/plans' },
    { label: 'Activity', path: '/activity' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-hairline)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-display text-xl md:text-2xl font-bold tracking-tight text-[var(--text-ink)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          aria-label="DISTRICT Home"
        >
          DISTRICT
        </button>

        {/* Zone 2: Clean single-line text navigation links (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] ${
                  active
                    ? 'text-[var(--text-ink)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className={`relative py-1 inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                pathname.startsWith('/admin')
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Cart + Theme Switch + Account Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/cart')}
            aria-label={cart.length > 0 ? `Open cart (${cart.length} items)` : 'Open cart'}
            title="Cart"
            className={`relative min-w-[40px] min-h-[40px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg border transition-colors cursor-pointer ${
              pathname === '/cart'
                ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:border-[var(--text-ink)]'
            }`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.85} />
            {cart.length > 0 && (
              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--accent)] text-white leading-none tabular-nums">
                {cart.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:border-[var(--text-ink)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.85} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.85} />
            )}
          </button>

          {isAuthenticated && currentUser ? (
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin' : '/profile')}
              aria-label={isAdmin ? 'Open admin dashboard' : 'Open profile and preferences'}
              className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                pathname === '/profile' || pathname.startsWith('/admin')
                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
              }`}
            >
              {isAdmin ? (
                <Shield className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              ) : (
                <User className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              )}
              <span>{currentUser.name.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Log in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
