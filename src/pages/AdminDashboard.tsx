import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Compass,
  Edit3,
  Eye,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { ExperienceImage } from '../components/ExperienceImage';
import { Modal } from '../components/Modal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import {
  CATEGORIES,
  CITIES,
  EXPERIENCE_IMAGE_PRESETS,
  EXPERIENCE_TYPES,
  GROUP_TYPES,
} from '../data/experiences';
import {
  Booking,
  BookingStatus,
  Category,
  City,
  Experience,
  ExperienceStatus,
  ExperienceType,
  GroupType,
  UserAccount,
} from '../types';
import { formatINR, isSafeImageUrl } from '../utils/filtering';

type AdminTab = 'dashboard' | 'experiences' | 'bookings' | 'users' | 'analytics' | 'settings';

interface ExperienceFormState {
  title: string;
  shortTagline: string;
  category: Category;
  city: City;
  location: string;
  venueName: string;
  venueAddress: string;
  price: number;
  date: string;
  time: string;
  duration: string;
  experienceType: ExperienceType;
  indoorOutdoor: 'Indoor' | 'Outdoor' | 'Both';
  status: ExperienceStatus;
  image: string;
  description: string;
  highlightsText: string;
  suitableFor: GroupType[];
}

const EMPTY_EXP_FORM: ExperienceFormState = {
  title: '',
  shortTagline: '',
  category: 'Music',
  city: 'Delhi',
  location: '',
  venueName: '',
  venueAddress: '',
  price: 599,
  date: 'Sat, 28 Nov',
  time: '7:00 PM',
  duration: '2 hours',
  experienceType: 'Live Event',
  indoorOutdoor: 'Indoor',
  status: 'Available',
  image: EXPERIENCE_IMAGE_PRESETS[0].url,
  description: '',
  highlightsText: 'Curated local venue\nSmall group capacity\nInstant mobile check-in',
  suitableFor: ['Friends', 'Couple'],
};

export const AdminDashboard: React.FC = () => {
  const {
    experiences,
    allBookings,
    addExperience,
    updateExperience,
    deleteExperience,
    updateBookingStatus,
    resetAllApplicationData,
    showToast,
  } = useApp();
  const { users, currentUser, logout, updateUserStatus } = useAuth();
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Experiences state
  const [expQuery, setExpQuery] = useState('');
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState<ExperienceFormState>(EMPTY_EXP_FORM);
  const [expFormError, setExpFormError] = useState('');
  const [confirmDeleteExp, setConfirmDeleteExp] = useState<Experience | null>(null);

  // Bookings state
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | 'All'>('All');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Users state
  const [userQuery, setUserQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);

  // Settings reset confirmation
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Metrics
  const totalRevenue = useMemo(
    () =>
      allBookings
        .filter((b) => b.status !== 'Cancelled')
        .reduce((sum, b) => sum + b.totalAmount, 0),
    [allBookings]
  );

  const filteredExperiences = useMemo(() => {
    const q = expQuery.trim().toLowerCase();
    if (!q) return experiences;
    return experiences.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q)
    );
  }, [experiences, expQuery]);

  const filteredBookings = useMemo(() => {
    const q = bookingQuery.trim().toLowerCase();
    return allBookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.attendeeName.toLowerCase().includes(q) ||
        b.attendeeEmail.toLowerCase().includes(q) ||
        b.experienceTitle.toLowerCase().includes(q)
      );
    });
  }, [allBookings, bookingQuery, bookingStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userQuery]);

  // Analytics datasets computed dynamically from local bookings & catalog
  const analytics = useMemo(() => {
    const byCategory = new Map<string, { count: number; revenue: number }>();
    const byExperience = new Map<string, { title: string; count: number; tickets: number; revenue: number }>();
    const byDate = new Map<string, { count: number; revenue: number }>();
    const byStatus: Record<BookingStatus, number> = { Confirmed: 0, Completed: 0, Cancelled: 0 };

    for (const b of allBookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;

      const catEntry = byCategory.get(b.category) ?? { count: 0, revenue: 0 };
      catEntry.count += 1;
      if (b.status !== 'Cancelled') catEntry.revenue += b.totalAmount;
      byCategory.set(b.category, catEntry);

      const expEntry = byExperience.get(b.experienceId) ?? {
        title: b.experienceTitle,
        count: 0,
        tickets: 0,
        revenue: 0,
      };
      expEntry.count += 1;
      expEntry.tickets += b.ticketCount;
      if (b.status !== 'Cancelled') expEntry.revenue += b.totalAmount;
      byExperience.set(b.experienceId, expEntry);

      const dateEntry = byDate.get(b.bookedAt) ?? { count: 0, revenue: 0 };
      dateEntry.count += 1;
      if (b.status !== 'Cancelled') dateEntry.revenue += b.totalAmount;
      byDate.set(b.bookedAt, dateEntry);
    }

    const categoriesRanked = [...byCategory.entries()]
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.count - a.count);

    const topExperiences = [...byExperience.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    const timeline = [...byDate.entries()]
      .map(([date, val]) => ({ date, ...val }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return { categoriesRanked, topExperiences, timeline, byStatus };
  }, [allBookings]);

  const openAddExperience = () => {
    setEditingExpId(null);
    setExpForm(EMPTY_EXP_FORM);
    setExpFormError('');
    setExpModalOpen(true);
  };

  const openEditExperience = (exp: Experience) => {
    setEditingExpId(exp.id);
    setExpForm({
      title: exp.title,
      shortTagline: exp.shortTagline,
      category: exp.category,
      city: exp.city,
      location: exp.location,
      venueName: exp.venueName,
      venueAddress: exp.venueAddress,
      price: exp.price,
      date: exp.date,
      time: exp.time,
      duration: exp.duration,
      experienceType: exp.experienceType,
      indoorOutdoor: exp.indoorOutdoor,
      status: exp.status,
      image: exp.image,
      description: exp.description,
      highlightsText: exp.highlights.join('\n'),
      suitableFor: exp.suitableFor,
    });
    setExpFormError('');
    setExpModalOpen(true);
  };

  const handleSaveExperience = (e: React.FormEvent) => {
    e.preventDefault();
    setExpFormError('');

    if (!expForm.title.trim() || !expForm.location.trim() || !expForm.description.trim()) {
      setExpFormError('Title, location, and description are required.');
      return;
    }
    if (!isSafeImageUrl(expForm.image)) {
      setExpFormError('Please pick a preset image or provide a valid http(s) / local image path.');
      return;
    }

    const highlights = expForm.highlightsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (editingExpId) {
      updateExperience(editingExpId, {
        title: expForm.title.trim(),
        shortTagline: expForm.shortTagline.trim() || expForm.description.trim().slice(0, 95),
        category: expForm.category,
        city: expForm.city,
        location: expForm.location.trim(),
        venueName: expForm.venueName.trim() || `${expForm.location.trim()} Venue`,
        venueAddress: expForm.venueAddress.trim() || `${expForm.location.trim()}, ${expForm.city}`,
        price: Math.max(0, Number(expForm.price) || 0),
        date: expForm.date.trim() || 'Sat, 28 Nov',
        time: expForm.time.trim() || '7:00 PM',
        duration: expForm.duration.trim() || '2 hours',
        experienceType: expForm.experienceType,
        indoorOutdoor: expForm.indoorOutdoor,
        status: expForm.status,
        image: expForm.image.trim(),
        gallery: [expForm.image.trim()],
        description: expForm.description.trim(),
        highlights: highlights.length > 0 ? highlights : ['Curated local experience'],
        suitableFor: expForm.suitableFor.length > 0 ? expForm.suitableFor : ['Friends'],
      });
    } else {
      addExperience({
        title: expForm.title.trim(),
        shortTagline: expForm.shortTagline.trim() || expForm.description.trim().slice(0, 95),
        category: expForm.category,
        description: expForm.description.trim(),
        image: expForm.image.trim(),
        gallery: [expForm.image.trim()],
        city: expForm.city,
        location: expForm.location.trim(),
        venueName: expForm.venueName.trim() || `${expForm.location.trim()} Space`,
        venueAddress: expForm.venueAddress.trim() || `${expForm.location.trim()}, ${expForm.city}`,
        distance: 3.5,
        price: Math.max(0, Number(expForm.price) || 0),
        rating: 4.8,
        reviewCount: 24,
        date: expForm.date.trim() || 'Sat, 28 Nov',
        availableDates: [expForm.date.trim() || 'Sat, 28 Nov', 'Sun, 29 Nov'],
        dateBucket: 'weekend',
        isoDate: '20261128T190000',
        time: expForm.time.trim() || '7:00 PM',
        availableTimes: [expForm.time.trim() || '7:00 PM', '8:30 PM'],
        duration: expForm.duration.trim() || '2 hours',
        experienceType: expForm.experienceType,
        indoorOutdoor: expForm.indoorOutdoor,
        groupSizeLabel: '1–8 guests',
        status: expForm.status,
        highlights: highlights.length > 0 ? highlights : ['Curated local experience'],
        inclusions: ['General entry pass', 'Instant mobile ticket confirmation'],
        importantInfo: ['Arrive 15 minutes before the scheduled start time.'],
        cancellationPolicy: 'Free cancellation or rescheduling up to 12 hours prior.',
        suitableFor: expForm.suitableFor.length > 0 ? expForm.suitableFor : ['Friends'],
        popularity: 85,
        studentPopular: Number(expForm.price) <= 850,
        trending: false,
        faqs: [
          {
            question: 'How do I check in at the venue?',
            answer: 'Present your mobile ticket confirmation at the entry desk.',
          },
        ],
      });
    }

    setExpModalOpen(false);
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of admin console');
    navigate('/login', { replace: true });
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'experiences', label: 'Experiences', icon: Compass },
    { id: 'bookings', label: 'Bookings', icon: Ticket },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const statusTone = (status: BookingStatus | ExperienceStatus | 'Active' | 'Inactive') => {
    if (status === 'Confirmed' || status === 'Completed' || status === 'Available' || status === 'Active') {
      return 'text-[var(--positive)]';
    }
    if (status === 'Paused' || status === 'Inactive') return 'text-[var(--warning)]';
    return 'text-[var(--danger)]';
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-ink)] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[var(--bg-surface)] border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="font-display text-xl font-bold tracking-tight text-[var(--text-ink)] cursor-pointer"
          >
            DISTRICT <span className="font-sans text-xs font-medium text-[var(--accent)]">Admin</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Admin navigation"
          className="flex lg:flex-col gap-1 p-3 overflow-x-auto no-scrollbar flex-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Storefront Link + Logout */}
        <div className="p-3 border-t border-[var(--border-hairline)] flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 lg:w-full inline-flex items-center justify-center lg:justify-start gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            <span>View storefront</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex-1 lg:w-full inline-flex items-center justify-center lg:justify-start gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 px-5 sm:px-8 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
          <div className="text-sm text-[var(--text-muted)]">
            Admin Console <span aria-hidden="true">/</span>{' '}
            <span className="font-semibold text-[var(--text-ink)] capitalize">{activeTab}</span>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === 'experiences' && (
              <button
                type="button"
                onClick={openAddExperience}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add experience</span>
              </button>
            )}
            <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
              {currentUser?.email}
            </span>
          </div>
        </header>

        <main className="p-5 sm:p-8 max-w-6xl w-full space-y-8">
          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total experiences', value: String(experiences.length), sub: `${experiences.filter((e) => e.status === 'Available').length} active` },
                  { label: 'Total bookings', value: String(allBookings.length), sub: `${analytics.byStatus.Confirmed} confirmed` },
                  { label: 'Registered users', value: String(users.length), sub: `${users.filter((u) => u.status === 'Active').length} active accounts` },
                  { label: 'Total revenue', value: formatINR(totalRevenue), sub: 'Excl. cancelled bookings' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5"
                  >
                    <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-ink)] tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-faint)]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Recent Bookings Table */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                    Recent bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                        <th className="px-5 py-3 font-semibold">Booking ID</th>
                        <th className="px-5 py-3 font-semibold">User</th>
                        <th className="px-5 py-3 font-semibold">Experience</th>
                        <th className="px-5 py-3 font-semibold text-right">Tickets</th>
                        <th className="px-5 py-3 font-semibold text-right">Total</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {allBookings.slice(0, 5).map((b) => (
                        <tr key={b.id} className="hover:bg-[var(--bg-subtle)]/50">
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                          <td className="px-5 py-3.5">{b.attendeeName}</td>
                          <td className="px-5 py-3.5 max-w-[220px] truncate">{b.experienceTitle}</td>
                          <td className="px-5 py-3.5 font-mono text-right tabular-nums">{b.ticketCount}</td>
                          <td className="px-5 py-3.5 font-mono text-right tabular-nums">
                            {formatINR(b.totalAmount)}
                          </td>
                          <td className={`px-5 py-3.5 text-xs font-semibold ${statusTone(b.status)}`}>
                            {b.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 2. EXPERIENCES MANAGEMENT */}
          {activeTab === 'experiences' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={expQuery}
                    onChange={(e) => setExpQuery(e.target.value)}
                    placeholder="Search experiences by title, city, or category..."
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={openAddExperience}
                  className="sm:hidden inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add experience</span>
                </button>
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                        <th className="px-4 py-3 font-semibold">Experience</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Location</th>
                        <th className="px-4 py-3 font-semibold">Schedule</th>
                        <th className="px-4 py-3 font-semibold text-right">Price</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredExperiences.map((exp) => (
                        <tr key={exp.id} className="hover:bg-[var(--bg-subtle)]/40">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-9 rounded-lg overflow-hidden bg-[var(--bg-subtle)] shrink-0">
                                <ExperienceImage
                                  src={exp.image}
                                  alt={exp.title}
                                  category={exp.category}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <span className="font-medium text-[var(--text-ink)] line-clamp-1 max-w-[200px]">
                                {exp.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{exp.category}</td>
                          <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                            {exp.location}, {exp.city}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                            {exp.date} · {exp.time}
                          </td>
                          <td className="px-4 py-3 font-mono text-right font-semibold tabular-nums">
                            {formatINR(exp.price)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Availability status for ${exp.title}`}
                              value={exp.status}
                              onChange={(e) =>
                                updateExperience(exp.id, {
                                  status: e.target.value as ExperienceStatus,
                                })
                              }
                              className={`text-xs font-semibold bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 cursor-pointer ${statusTone(
                                exp.status
                              )}`}
                            >
                              <option value="Available">Available</option>
                              <option value="Sold Out">Sold Out</option>
                              <option value="Paused">Paused</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditExperience(exp)}
                                aria-label={`Edit ${exp.title}`}
                                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteExp(exp)}
                                aria-label={`Delete ${exp.title}`}
                                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. BOOKINGS MANAGEMENT */}
          {activeTab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookingQuery}
                    onChange={(e) => setBookingQuery(e.target.value)}
                    placeholder="Search by booking ID, guest, or experience..."
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(['All', 'Confirmed', 'Completed', 'Cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookingStatusFilter(st)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                        bookingStatusFilter === st
                          ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                        <th className="px-4 py-3 font-semibold">Booking ID</th>
                        <th className="px-4 py-3 font-semibold">User</th>
                        <th className="px-4 py-3 font-semibold">Experience</th>
                        <th className="px-4 py-3 font-semibold">Booked on</th>
                        <th className="px-4 py-3 font-semibold">Event date</th>
                        <th className="px-4 py-3 font-semibold text-right">Tickets</th>
                        <th className="px-4 py-3 font-semibold text-right">Total</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[var(--bg-subtle)]/40">
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium">{b.attendeeName}</p>
                            <p className="text-xs text-[var(--text-faint)]">{b.attendeeEmail}</p>
                          </td>
                          <td className="px-4 py-3.5 max-w-[200px] truncate">{b.experienceTitle}</td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                            {b.bookedAt}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[var(--text-muted)]">
                            {b.date} · {b.time}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right tabular-nums">
                            {b.ticketCount}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right font-semibold tabular-nums">
                            {formatINR(b.totalAmount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              aria-label={`Booking status for ${b.id}`}
                              value={b.status}
                              onChange={(e) =>
                                updateBookingStatus(b.id, e.target.value as BookingStatus)
                              }
                              className={`text-xs font-semibold bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 cursor-pointer ${statusTone(
                                b.status
                              )}`}
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. USERS MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search users by name or email..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                />
              </div>

              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                        <th className="px-5 py-3 font-semibold">Name</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                        <th className="px-5 py-3 font-semibold">Role</th>
                        <th className="px-5 py-3 font-semibold">Registered</th>
                        <th className="px-5 py-3 font-semibold text-right">Bookings</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredUsers.map((u) => {
                        const count = allBookings.filter((b) => b.userId === u.id).length;
                        return (
                          <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/40">
                            <td className="px-5 py-3.5 font-medium">{u.name}</td>
                            <td className="px-5 py-3.5 text-xs text-[var(--text-muted)]">{u.email}</td>
                            <td className="px-5 py-3.5 text-xs capitalize text-[var(--text-muted)]">
                              {u.role}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                              {u.createdAt}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-right tabular-nums">{count}</td>
                            <td className="px-5 py-3.5">
                              {u.role === 'admin' ? (
                                <span className="text-xs font-semibold text-[var(--positive)]">
                                  Active
                                </span>
                              ) : (
                                <select
                                  aria-label={`Status for ${u.name}`}
                                  value={u.status}
                                  onChange={(e) =>
                                    updateUserStatus(
                                      u.id,
                                      e.target.value as 'Active' | 'Inactive'
                                    )
                                  }
                                  className={`text-xs font-semibold bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 cursor-pointer ${statusTone(
                                    u.status
                                  )}`}
                                >
                                  <option value="Active">Active</option>
                                  <option value="Inactive">Inactive</option>
                                </select>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedUser(u)}
                                className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. ANALYTICS (Pure SVG / CSS visualizations) */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bookings Over Time Bar Chart */}
                <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                      Bookings over time
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Daily booking volume calculated from local records
                    </p>
                  </div>
                  <div className="h-44 flex items-end gap-3 pt-4">
                    {analytics.timeline.map((point) => {
                      const maxCount = Math.max(1, ...analytics.timeline.map((t) => t.count));
                      const pct = Math.max(14, Math.round((point.count / maxCount) * 100));
                      return (
                        <div key={point.date} className="flex-1 flex flex-col items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold tabular-nums">
                            {point.count}
                          </span>
                          <div className="w-full bg-[var(--bg-subtle)] rounded-t-lg h-32 flex items-end overflow-hidden">
                            <div
                              style={{ height: `${pct}%` }}
                              className="w-full bg-[var(--accent)] rounded-t-lg transition-all"
                            />
                          </div>
                          <span className="font-mono text-[10px] text-[var(--text-faint)]">
                            {point.date.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Revenue Trend SVG Chart */}
                <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                        Revenue trend
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Confirmed & completed bookings
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-[var(--text-ink)] tabular-nums">
                      {formatINR(totalRevenue)}
                    </span>
                  </div>

                  {analytics.timeline.length >= 2 ? (
                    <svg
                      viewBox="0 0 360 130"
                      className="w-full h-40 overflow-visible"
                      role="img"
                      aria-label="Revenue trend line chart"
                    >
                      {(() => {
                        const maxRev = Math.max(1, ...analytics.timeline.map((t) => t.revenue));
                        const pts = analytics.timeline.map((t, i) => {
                          const x = (i / Math.max(1, analytics.timeline.length - 1)) * 330 + 15;
                          const y = 110 - (t.revenue / maxRev) * 90;
                          return { x, y, ...t };
                        });
                        const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                        const areaPath = `${linePath} L ${pts[pts.length - 1].x} 115 L ${pts[0].x} 115 Z`;
                        return (
                          <>
                            <path d={areaPath} fill="var(--accent)" opacity="0.12" />
                            <path
                              d={linePath}
                              fill="none"
                              stroke="var(--accent)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {pts.map((p) => (
                              <g key={p.date}>
                                <circle cx={p.x} cy={p.y} r="4" fill="var(--accent)" />
                                <text
                                  x={p.x}
                                  y="128"
                                  textAnchor="middle"
                                  fontSize="9"
                                  fill="var(--text-faint)"
                                  fontFamily="var(--font-mono)"
                                >
                                  {p.date.slice(5)}
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  ) : (
                    <p className="text-sm text-[var(--text-muted)] py-10 text-center">
                      Create bookings on multiple dates to view the revenue curve.
                    </p>
                  )}
                </section>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Popular Categories */}
                <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                    Popular experience categories
                  </h2>
                  <div className="space-y-3">
                    {analytics.categoriesRanked.map((cat) => {
                      const pct = Math.round((cat.count / Math.max(1, allBookings.length)) * 100);
                      return (
                        <div key={cat.name} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--text-ink)]">{cat.name}</span>
                            <span className="font-mono text-[var(--text-muted)] tabular-nums">
                              {cat.count} bookings ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full bg-[var(--text-ink)] rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Booking Status Distribution + Most Booked */}
                <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6">
                  <div className="space-y-3">
                    <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                      Booking status distribution
                    </h2>
                    <div className="h-3 rounded-full overflow-hidden flex bg-[var(--bg-subtle)]">
                      {(['Confirmed', 'Completed', 'Cancelled'] as BookingStatus[]).map((st) => {
                        const pct = (analytics.byStatus[st] / Math.max(1, allBookings.length)) * 100;
                        const bg =
                          st === 'Confirmed'
                            ? 'bg-[var(--positive)]'
                            : st === 'Completed'
                              ? 'bg-[var(--text-ink)]'
                              : 'bg-[var(--danger)]';
                        return <div key={st} style={{ width: `${pct}%` }} className={bg} />;
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                      <div>
                        <p className="text-[var(--text-muted)]">Confirmed</p>
                        <p className="font-mono font-bold text-[var(--positive)] tabular-nums">
                          {analytics.byStatus.Confirmed}
                        </p>
                      </div>
                      <div>
                        <p className="text-[var(--text-muted)]">Completed</p>
                        <p className="font-mono font-bold text-[var(--text-ink)] tabular-nums">
                          {analytics.byStatus.Completed}
                        </p>
                      </div>
                      <div>
                        <p className="text-[var(--text-muted)]">Cancelled</p>
                        <p className="font-mono font-bold text-[var(--danger)] tabular-nums">
                          {analytics.byStatus.Cancelled}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                    <h3 className="font-display text-base font-bold text-[var(--text-ink)]">
                      Most booked experiences
                    </h3>
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {analytics.topExperiences.map((item) => (
                        <div
                          key={item.title}
                          className="py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--text-ink)] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-faint)] tabular-nums">
                              {item.count} bookings · {item.tickets} tickets
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-[var(--text-ink)] tabular-nums shrink-0">
                            {formatINR(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 6. SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-6">
              <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  Appearance
                </h2>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-ink)]">Theme mode</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode across user and
                      admin views.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'}</span>
                  </button>
                </div>
              </section>

              <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                    Testing & Data Reset
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)] leading-relaxed">
                    Restore the default catalog of experiences, sample users, and initial bookings
                    before starting a new usability test session.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset application data</span>
                </button>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Experience Modal */}
      <Modal
        isOpen={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title={editingExpId ? 'Edit experience' : 'Add new experience'}
        subtitle="Changes persist locally and update the storefront immediately."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveExperience} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Experience title</label>
              <input
                type="text"
                required
                value={expForm.title}
                onChange={(e) => setExpForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Acoustic Courtyard Evening"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={expForm.category}
                onChange={(e) =>
                  setExpForm((f) => ({ ...f, category: e.target.value as Category }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">City</label>
              <select
                value={expForm.city}
                onChange={(e) => setExpForm((f) => ({ ...f, city: e.target.value as City }))}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Neighbourhood / Location</label>
              <input
                type="text"
                required
                value={expForm.location}
                onChange={(e) => setExpForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g., Indiranagar"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Venue name</label>
              <input
                type="text"
                value={expForm.venueName}
                onChange={(e) => setExpForm((f) => ({ ...f, venueName: e.target.value }))}
                placeholder="e.g., The Courtyard Hall"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Price (₹)</label>
              <input
                type="number"
                min={0}
                value={expForm.price}
                onChange={(e) => setExpForm((f) => ({ ...f, price: Number(e.target.value) }))}
                className="w-full min-h-[42px] px-3 py-2 font-mono text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Availability status</label>
              <select
                value={expForm.status}
                onChange={(e) =>
                  setExpForm((f) => ({ ...f, status: e.target.value as ExperienceStatus }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              >
                <option value="Available">Available</option>
                <option value="Sold Out">Sold Out</option>
                <option value="Paused">Paused</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="text"
                value={expForm.date}
                onChange={(e) => setExpForm((f) => ({ ...f, date: e.target.value }))}
                placeholder="Sat, 28 Nov"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Time & Duration</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={expForm.time}
                  onChange={(e) => setExpForm((f) => ({ ...f, time: e.target.value }))}
                  placeholder="7:00 PM"
                  className="w-full min-h-[42px] px-2.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
                />
                <input
                  type="text"
                  value={expForm.duration}
                  onChange={(e) => setExpForm((f) => ({ ...f, duration: e.target.value }))}
                  placeholder="2 hours"
                  className="w-full min-h-[42px] px-2.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Format</label>
              <select
                value={expForm.experienceType}
                onChange={(e) =>
                  setExpForm((f) => ({ ...f, experienceType: e.target.value as ExperienceType }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              >
                {EXPERIENCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Indoor / Outdoor</label>
              <select
                value={expForm.indoorOutdoor}
                onChange={(e) =>
                  setExpForm((f) => ({
                    ...f,
                    indoorOutdoor: e.target.value as 'Indoor' | 'Outdoor' | 'Both',
                  }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              >
                <option value="Indoor">Indoor</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Both">Both</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Cover photo preset or URL</label>
              <select
                value={
                  EXPERIENCE_IMAGE_PRESETS.some((p) => p.url === expForm.image)
                    ? expForm.image
                    : ''
                }
                onChange={(e) => {
                  if (e.target.value) setExpForm((f) => ({ ...f, image: e.target.value }));
                }}
                className="w-full min-h-[40px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl mb-2"
              >
                <option value="">Custom image URL below</option>
                {EXPERIENCE_IMAGE_PRESETS.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={expForm.image}
                onChange={(e) => setExpForm((f) => ({ ...f, image: e.target.value }))}
                placeholder="/src/assets/images/..."
                className="w-full min-h-[40px] px-3 py-2 text-xs font-mono bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Short tagline</label>
              <input
                type="text"
                value={expForm.shortTagline}
                onChange={(e) => setExpForm((f) => ({ ...f, shortTagline: e.target.value }))}
                placeholder="One crisp line shown on experience cards"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={expForm.description}
                onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Full description for the experience details page..."
                className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl resize-none"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-xs font-semibold mb-1.5">Suitable for</span>
              <div className="flex flex-wrap gap-2">
                {GROUP_TYPES.map((gt) => {
                  const selected = expForm.suitableFor.includes(gt);
                  return (
                    <button
                      key={gt}
                      type="button"
                      onClick={() =>
                        setExpForm((f) => ({
                          ...f,
                          suitableFor: selected
                            ? f.suitableFor.filter((g) => g !== gt)
                            : [...f.suitableFor, gt],
                        }))
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        selected
                          ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)] border-[var(--text-ink)]'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {gt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {expFormError && (
            <p className="text-xs font-medium text-[var(--danger)]">{expFormError}</p>
          )}

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setExpModalOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
            >
              {editingExpId ? 'Save changes' : 'Create experience'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Experience Confirmation */}
      <Modal
        isOpen={Boolean(confirmDeleteExp)}
        onClose={() => setConfirmDeleteExp(null)}
        title="Delete experience?"
        subtitle={confirmDeleteExp?.title}
        footer={
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmDeleteExp(null)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDeleteExp) deleteExperience(confirmDeleteExp.id);
                setConfirmDeleteExp(null);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold cursor-pointer"
            >
              Delete
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)]">
          This removes the listing from the local catalog immediately. Existing historical bookings
          remain preserved.
        </p>
      </Modal>

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Booking ${selectedBooking?.id ?? ''}`}
        subtitle={selectedBooking?.experienceTitle}
      >
        {selectedBooking && (
          <dl className="divide-y divide-[var(--border-subtle)] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Guest</dt>
              <dd className="font-medium text-right">{selectedBooking.attendeeName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Contact</dt>
              <dd className="text-xs text-right">
                {selectedBooking.attendeeEmail}
                <br />
                {selectedBooking.attendeePhone}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Venue</dt>
              <dd className="text-right">
                {selectedBooking.venueName}, {selectedBooking.city}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Event schedule</dt>
              <dd className="text-right">
                {selectedBooking.date} · {selectedBooking.time}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Tickets & Total</dt>
              <dd className="font-mono font-semibold text-right tabular-nums">
                {selectedBooking.ticketCount} × {formatINR(selectedBooking.pricePerTicket)} →{' '}
                {formatINR(selectedBooking.totalAmount)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Status</dt>
              <dd className={`font-semibold ${statusTone(selectedBooking.status)}`}>
                {selectedBooking.status}
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      {/* User Details Modal */}
      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name ?? 'User'}
        subtitle={selectedUser?.email}
      >
        {selectedUser && (
          <div className="space-y-4 text-sm">
            <dl className="divide-y divide-[var(--border-subtle)]">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-muted)]">Role</dt>
                <dd className="capitalize font-medium">{selectedUser.role}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-muted)]">City</dt>
                <dd className="font-medium">{selectedUser.profile.city}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-muted)]">Preferred budget</dt>
                <dd className="font-mono font-medium">
                  Up to {formatINR(selectedUser.profile.budgetMax)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-muted)]">Registered</dt>
                <dd className="font-mono">{selectedUser.createdAt}</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-muted)]">Total bookings</dt>
                <dd className="font-mono font-semibold">
                  {allBookings.filter((b) => b.userId === selectedUser.id).length}
                </dd>
              </div>
            </dl>
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                Favourite categories
              </p>
              <p className="text-sm text-[var(--text-ink)]">
                {selectedUser.profile.preferredCategories.join(', ') || 'None selected'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Reset Application Data Confirmation */}
      <Modal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset application data?"
        subtitle="Restores default experiences, bookings, and sample accounts."
        footer={
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllApplicationData();
                setResetConfirmOpen(false);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--danger)] text-white text-sm font-semibold cursor-pointer"
            >
              Confirm reset
            </button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          All custom experiences, newly created user accounts, plans, and bookings stored in this
          browser will be restored to the initial dataset. Your current admin session stays active.
        </p>
      </Modal>
    </div>
  );
};
