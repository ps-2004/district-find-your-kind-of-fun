import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  LogOut,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import { CATEGORIES, CITIES, GROUP_TYPES } from '../data/experiences';
import { Category, City, GroupType, NotificationSettings } from '../types';
import { computeRecommendationScore, formatINR, isSafeImageUrl } from '../utils/filtering';

const AVATAR_SWATCHES = ['#6C47FF', '#1F6B48', '#2563EB', '#9333EA', '#0D9488', '#141413'];

export const Profile: React.FC = () => {
  const { experiences, profile, updateProfile, showToast } = useApp();
  const { currentUser, isAdmin, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { navigate } = useRouter();

  const [avatarUrlInput, setAvatarUrlInput] = useState(profile.avatarUrl ?? '');
  const [avatarUrlError, setAvatarUrlError] = useState('');

  const toggleCategory = (cat: Category) => {
    const exists = profile.preferredCategories.includes(cat);
    const next = exists
      ? profile.preferredCategories.filter((c) => c !== cat)
      : [...profile.preferredCategories, cat];
    updateProfile({ preferredCategories: next });
  };

  const toggleNotification = (key: keyof NotificationSettings) => {
    updateProfile({
      notifications: {
        ...profile.notifications,
        [key]: !profile.notifications[key],
      },
    });
  };

  const handleApplyAvatarUrl = () => {
    const trimmed = avatarUrlInput.trim();
    if (!trimmed) {
      updateProfile({ avatarUrl: undefined });
      setAvatarUrlError('');
      showToast('Avatar image cleared');
      return;
    }
    if (!isSafeImageUrl(trimmed)) {
      setAvatarUrlError('Please enter a valid http(s) or local image path.');
      return;
    }
    setAvatarUrlError('');
    updateProfile({ avatarUrl: trimmed });
    showToast('Avatar image updated');
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of your account');
    navigate('/login');
  };

  // Live preview of top 3 recommendations influenced by profile preferences
  const topRecommendations = useMemo(() => {
    return [...experiences]
      .filter((e) => e.city === profile.city && e.status !== 'Paused')
      .sort((a, b) => computeRecommendationScore(b, profile) - computeRecommendationScore(a, profile))
      .slice(0, 3);
  }, [experiences, profile]);

  const budgetOptions = [
    { label: 'Under ₹500', value: 500 },
    { label: 'Under ₹900', value: 900 },
    { label: 'Under ₹1,500', value: 1500 },
    { label: 'Any budget', value: 2500 },
  ];

  const notificationItems: {
    key: keyof NotificationSettings;
    title: string;
    description: string;
  }[] = [
    {
      key: 'bookingReminders',
      title: 'Booking reminders',
      description: 'Get timely reminders before upcoming shows and workshops.',
    },
    {
      key: 'weekendPicks',
      title: 'Weekly weekend picks',
      description: 'Curated local experiences matching your budget and categories.',
    },
    {
      key: 'groupUpdates',
      title: 'Group plan activity',
      description: 'Updates when options or votes change in your shared outings.',
    },
    {
      key: 'priceAlerts',
      title: 'Budget-friendly alerts',
      description: 'Alerts when popular experiences drop within your budget range.',
    },
  ];

  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {currentUser?.role === 'admin' ? 'Administrator account' : 'Member profile'}{' '}
            <span aria-hidden="true">·</span> Preferences & settings
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Profile & Preferences
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] max-w-xl">
            Manage your account details, interests, budget, theme, and notification preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-xs sm:text-sm font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Shield className="w-4 h-4" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-xs sm:text-sm font-medium text-[var(--text-ink)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Account, Preferences & Settings */}
        <div className="lg:col-span-7 space-y-6">
          {/* Account Details */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-4">
              {profile.avatarUrl && isSafeImageUrl(profile.avatarUrl) ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-14 h-14 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-full text-white font-display font-bold text-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: profile.avatarColor || '#6C47FF' }}
                >
                  {initials || 'U'}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)] truncate">
                  {profile.name}
                </h2>
                <p className="text-xs text-[var(--text-muted)] truncate">{profile.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                >
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={profile.name}
                  onChange={(e) => updateProfile({ name: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                >
                  Email address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-muted)] cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                >
                  Phone number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => updateProfile({ phone: e.target.value })}
                  placeholder="+91 98100 00214"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                >
                  Home city
                </label>
                <select
                  id="profile-city"
                  value={profile.city}
                  onChange={(e) => {
                    updateProfile({ city: e.target.value as City });
                    showToast(`Updated home city to ${e.target.value}`);
                  }}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)] cursor-pointer"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Avatar Customization */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">Avatar colour</span>
                <div className="flex items-center gap-2">
                  {AVATAR_SWATCHES.map((swatch) => {
                    const selected = profile.avatarColor === swatch && !profile.avatarUrl;
                    return (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Select avatar colour ${swatch}`}
                        onClick={() => updateProfile({ avatarColor: swatch, avatarUrl: undefined })}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                          selected ? 'ring-2 ring-offset-2 ring-[var(--text-ink)] scale-105' : ''
                        }`}
                        style={{ backgroundColor: swatch }}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-avatar-url"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                >
                  Avatar image URL (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id="profile-avatar-url"
                    type="url"
                    value={avatarUrlInput}
                    onChange={(e) => setAvatarUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyAvatarUrl}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-xs font-semibold text-[var(--text-ink)] cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
                {avatarUrlError && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{avatarUrlError}</p>
                )}
              </div>
            </div>
          </section>

          {/* Preferred Categories */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                Preferred interests
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Pick the activities you enjoy most. Selected:{' '}
                <span className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                  {profile.preferredCategories.length}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = profile.preferredCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCategory(cat)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-body)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Typical Budget & Going-Out Style */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                Preferred budget
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Experiences within this range are prioritized in your recommendations.
              </p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {budgetOptions.map((opt) => {
                  const active = profile.budgetMax === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateProfile({ budgetMax: opt.value });
                        showToast(`Budget preference set to ${opt.label}`);
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-[var(--border-subtle)]">
              <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                Who do you usually go out with?
              </h2>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GROUP_TYPES.map((gt: GroupType) => {
                  const active = profile.preferredGroupType === gt;
                  return (
                    <button
                      key={gt}
                      type="button"
                      onClick={() => {
                        updateProfile({ preferredGroupType: gt });
                        showToast(`Default group preference set to ${gt}`);
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                      }`}
                    >
                      {gt}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Appearance & Notifications */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  Appearance
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Switch between warm daylight and charcoal dark mode.
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="pt-5 border-t border-[var(--border-subtle)] space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--text-ink)]" />
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  Notifications
                </h2>
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {notificationItems.map((item) => {
                  const enabled = Boolean(profile.notifications?.[item.key]);
                  return (
                    <div
                      key={item.key}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--text-ink)]">{item.title}</p>
                        <p className="text-xs text-[var(--text-muted)]">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.title}
                        onClick={() => toggleNotification(item.key)}
                        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                          enabled ? 'bg-[var(--accent)]' : 'bg-[var(--border-hairline)]'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right: Live Local Recommendation Preview */}
        <aside className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-medium text-[var(--accent)]">Live preference preview</p>
            <h2 className="mt-1 font-display text-lg font-bold text-[var(--text-ink)]">
              Top recommendations in {profile.city}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Updates instantly as you change categories, budget, city, or group style.
            </p>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {topRecommendations.map((exp, idx) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => navigate(`/experience/${exp.id}`)}
                className="w-full py-3.5 flex items-start justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[var(--text-muted)]">
                    0{idx + 1}. {exp.category} · {exp.location}
                  </p>
                  <p className="font-display text-sm font-bold text-[var(--text-ink)] group-hover:text-[var(--accent)] transition-colors truncate">
                    {exp.title}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-[var(--text-ink)] tabular-nums shrink-0">
                  {formatINR(exp.price)}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            <span>See personalized Discover feed</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
};
