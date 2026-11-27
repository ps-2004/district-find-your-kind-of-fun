import React from 'react';
import { CalendarHeart, Compass, Search, Sparkles, Ticket } from 'lucide-react';
import { useRouter } from '../context/RouterContext';

export const BottomNav: React.FC = () => {
  const { pathname, navigate } = useRouter();

  // Hide bottom tab bar on detail, checkout, auth, and admin screens
  if (
    pathname.startsWith('/experience/') ||
    pathname.startsWith('/checkout/') ||
    pathname.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/signup'
  ) {
    return null;
  }

  const tabs = [
    { label: 'Discover', path: '/', icon: Compass },
    { label: 'Explore', path: '/explore', icon: Search },
    { label: 'AI Plan', path: '/planner', icon: Sparkles },
    { label: 'Plans', path: '/plans', icon: CalendarHeart },
    { label: 'Activity', path: '/activity', icon: Ticket },
  ];

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)]"
    >
      <div className="grid grid-cols-5 h-16 items-center max-w-lg mx-auto">
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] w-full transition-colors duration-150 cursor-pointer ${
                active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
              <span className="text-[11px] font-medium mt-0.5 leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
