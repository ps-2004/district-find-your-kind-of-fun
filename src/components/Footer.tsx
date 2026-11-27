import React from 'react';
import { useRouter } from '../context/RouterContext';

export const Footer: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <footer className="mt-16 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] pb-20 lg:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="max-w-md">
            <span className="font-display text-xl font-bold tracking-tight text-[var(--text-ink)]">
              DISTRICT
            </span>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Find your kind of fun. Discover, compare, plan, and book urban experiences with
              clarity.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-[var(--text-ink)]">Discover</p>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    Explore All
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/planner')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    AI Weekend Planner
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/compare')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    Compare Options
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-[var(--text-ink)]">Plan & Account</p>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/plans')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    Group Plans
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/activity')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    My Activity
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="hover:text-[var(--text-ink)] cursor-pointer"
                  >
                    Profile & Preferences
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
