import { Booking, GroupPlan, UserAccount, UserDataBundle, UserProfile } from '../types';

export const STORAGE_KEYS = {
  USERS: 'district_users_v2',
  SESSION: 'district_session_v2',
  EXPERIENCES: 'district_experiences_v2',
  BOOKINGS: 'district_bookings_v2',
  USER_DATA_MAP: 'district_user_data_v2',
  THEME: 'district_theme_v1',
};

/** Lightweight deterministic digest for client-side prototype authentication only. */
export function hashLocalPassword(raw: string): string {
  const salted = `district-proto-v2::${raw}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < salted.length; i += 1) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `loc_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export const DEFAULT_GUEST_PROFILE: UserProfile = {
  name: 'Guest Explorer',
  age: 22,
  occupation: 'Explorer',
  email: '',
  phone: '',
  avatarColor: '#6C47FF',
  city: 'Delhi',
  preferredCategories: ['Comedy', 'Music', 'Food', 'Sports'],
  budgetMax: 1000,
  preferredGroupType: 'Friends',
  notifications: {
    bookingReminders: true,
    weekendPicks: true,
    groupUpdates: true,
    priceAlerts: false,
  },
};

export const SEED_USERS: UserAccount[] = [
  {
    id: 'usr-aarav',
    name: 'Aarav Sharma',
    email: 'user@district.local',
    phone: '+91 98100 00214',
    role: 'user',
    passwordDigest: hashLocalPassword('User123!'),
    avatarColor: '#6C47FF',
    createdAt: '2026-10-14',
    status: 'Active',
    profile: {
      name: 'Aarav Sharma',
      age: 21,
      occupation: 'College student',
      email: 'user@district.local',
      phone: '+91 98100 00214',
      avatarColor: '#6C47FF',
      city: 'Delhi',
      preferredCategories: ['Comedy', 'Music', 'Food', 'Sports'],
      budgetMax: 900,
      preferredGroupType: 'Friends',
      notifications: {
        bookingReminders: true,
        weekendPicks: true,
        groupUpdates: true,
        priceAlerts: false,
      },
    },
  },
  {
    id: 'usr-admin',
    name: 'District Admin',
    email: 'admin@district.local',
    phone: '+91 98100 00001',
    role: 'admin',
    passwordDigest: hashLocalPassword('DistrictAdmin123!'),
    avatarColor: '#141413',
    createdAt: '2026-09-01',
    status: 'Active',
    profile: {
      name: 'District Admin',
      age: 29,
      occupation: 'Operations Lead',
      email: 'admin@district.local',
      phone: '+91 98100 00001',
      avatarColor: '#141413',
      city: 'Delhi',
      preferredCategories: ['Music', 'Food', 'Art and culture'],
      budgetMax: 2500,
      preferredGroupType: 'Friends',
      notifications: {
        bookingReminders: true,
        weekendPicks: false,
        groupUpdates: true,
        priceAlerts: false,
      },
    },
  },
  {
    id: 'usr-meera',
    name: 'Meera Kapoor',
    email: 'meera.kapoor@district.local',
    phone: '+91 98204 51920',
    role: 'user',
    passwordDigest: hashLocalPassword('Meera123!'),
    avatarColor: '#1F6B48',
    createdAt: '2026-10-22',
    status: 'Active',
    profile: {
      name: 'Meera Kapoor',
      age: 24,
      occupation: 'Product Designer',
      email: 'meera.kapoor@district.local',
      phone: '+91 98204 51920',
      avatarColor: '#1F6B48',
      city: 'Mumbai',
      preferredCategories: ['Music', 'Art and culture', 'Date ideas'],
      budgetMax: 1500,
      preferredGroupType: 'Couple',
      notifications: {
        bookingReminders: true,
        weekendPicks: true,
        groupUpdates: true,
        priceAlerts: true,
      },
    },
  },
  {
    id: 'usr-rohan',
    name: 'Rohan Verma',
    email: 'rohan.verma@district.local',
    phone: '+91 98765 44102',
    role: 'user',
    passwordDigest: hashLocalPassword('Rohan123!'),
    avatarColor: '#2563EB',
    createdAt: '2026-11-03',
    status: 'Active',
    profile: {
      name: 'Rohan Verma',
      age: 23,
      occupation: 'Software Engineer',
      email: 'rohan.verma@district.local',
      phone: '+91 98765 44102',
      avatarColor: '#2563EB',
      city: 'Chandigarh',
      preferredCategories: ['Adventure', 'Comedy', 'Sports'],
      budgetMax: 1000,
      preferredGroupType: 'Friends',
      notifications: {
        bookingReminders: true,
        weekendPicks: true,
        groupUpdates: false,
        priceAlerts: true,
      },
    },
  },
];

export const SEED_BOOKINGS: Booking[] = [
  {
    id: 'DST-2026-4102',
    userId: 'usr-aarav',
    experienceId: 'del-comedy-cellar',
    experienceTitle: 'Late-Night Stand-Up: Crowd Work Special',
    experienceImage: '/src/assets/images/exp_standup_comedy_1795760780854.jpg',
    category: 'Comedy',
    city: 'Delhi',
    venueName: 'Stage 14 Comedy Room',
    location: 'Hauz Khas Village',
    date: 'Tonight, 27 Nov',
    isoDate: '20261127T200000',
    time: '8:00 PM',
    ticketCount: 3,
    pricePerTicket: 399,
    convenienceFee: 96,
    gstAmount: 17,
    totalAmount: 1310,
    attendeeName: 'Aarav Sharma',
    attendeeEmail: 'user@district.local',
    attendeePhone: '+91 98100 00214',
    bookedAt: '2026-11-24',
    status: 'Confirmed',
  },
  {
    id: 'DST-2026-3891',
    userId: 'usr-aarav',
    experienceId: 'del-bowling-social',
    experienceTitle: 'Retro Lanes Bowling & Board Game Night',
    experienceImage: '/src/assets/images/exp_gaming_bowling_1795760788246.jpg',
    category: 'Sports',
    city: 'Delhi',
    venueName: 'Alley Six Social',
    location: 'Vasant Kunj',
    date: 'Sat, 14 Nov',
    isoDate: '20261114T190000',
    time: '7:00 PM',
    ticketCount: 4,
    pricePerTicket: 650,
    convenienceFee: 208,
    gstAmount: 37,
    totalAmount: 2845,
    attendeeName: 'Aarav Sharma',
    attendeeEmail: 'user@district.local',
    attendeePhone: '+91 98100 00214',
    bookedAt: '2026-11-12',
    status: 'Completed',
  },
  {
    id: 'DST-2026-4189',
    userId: 'usr-meera',
    experienceId: 'mum-jazz-bandra',
    experienceTitle: 'Vinyl & Live Brass: Bandra Listening Room',
    experienceImage: '/src/assets/images/exp_acoustic_jazz_1795760787735.jpg',
    category: 'Music',
    city: 'Mumbai',
    venueName: 'Needle & Note Room',
    location: 'Bandra West',
    date: 'Tonight, 27 Nov',
    isoDate: '20261127T203000',
    time: '8:30 PM',
    ticketCount: 2,
    pricePerTicket: 899,
    convenienceFee: 144,
    gstAmount: 26,
    totalAmount: 1968,
    attendeeName: 'Meera Kapoor',
    attendeeEmail: 'meera.kapoor@district.local',
    attendeePhone: '+91 98204 51920',
    bookedAt: '2026-11-23',
    status: 'Confirmed',
  },
  {
    id: 'DST-2026-4215',
    userId: 'usr-rohan',
    experienceId: 'chd-sukhna-kayak',
    experienceTitle: 'Sunrise Kayaking & Trail Coffee',
    experienceImage: '/src/assets/images/exp_adventure_kayak_1795760785608.jpg',
    category: 'Adventure',
    city: 'Chandigarh',
    venueName: 'Foothill Paddle Club',
    location: 'Sukhna Outskirts',
    date: 'Sun, 29 Nov',
    isoDate: '20261129T063000',
    time: '6:30 AM',
    ticketCount: 4,
    pricePerTicket: 799,
    convenienceFee: 256,
    gstAmount: 46,
    totalAmount: 3498,
    attendeeName: 'Rohan Verma',
    attendeeEmail: 'rohan.verma@district.local',
    attendeePhone: '+91 98765 44102',
    bookedAt: '2026-11-25',
    status: 'Confirmed',
  },
  {
    id: 'DST-2026-3940',
    userId: 'usr-meera',
    experienceId: 'mum-gallery-colaba',
    experienceTitle: 'Colaba Contemporary Art & Espresso Crawl',
    experienceImage: '/src/assets/images/exp_art_gallery_1795760785756.jpg',
    category: 'Art and culture',
    city: 'Mumbai',
    venueName: 'Apollo Pier Art Collective',
    location: 'Colaba',
    date: 'Sat, 21 Nov',
    isoDate: '20261121T150000',
    time: '3:00 PM',
    ticketCount: 2,
    pricePerTicket: 499,
    convenienceFee: 80,
    gstAmount: 14,
    totalAmount: 1092,
    attendeeName: 'Meera Kapoor',
    attendeeEmail: 'meera.kapoor@district.local',
    attendeePhone: '+91 98204 51920',
    bookedAt: '2026-11-18',
    status: 'Cancelled',
  },
];

export const SEED_USER_PLANS: GroupPlan[] = [
  {
    id: 'plan-weekend-crew',
    name: 'Saturday Outing with Hostel Crew',
    outingDate: 'Sat, 28 Nov',
    groupType: 'Friends',
    groupSize: 4,
    budgetPerPerson: 700,
    experienceIds: ['del-indie-courtyard', 'del-bowling-social', 'del-comedy-cellar'],
    preferredExperienceId: 'del-indie-courtyard',
    votes: {
      'del-indie-courtyard': 3,
      'del-bowling-social': 2,
      'del-comedy-cellar': 1,
    },
    userVotedIds: ['del-indie-courtyard'],
    notes: 'Keeping budget under ₹700 per person so everyone can join after 6 PM.',
    createdAt: '2026-11-24',
  },
];

export const EMPTY_USER_BUNDLE: UserDataBundle = {
  favourites: [],
  compareIds: [],
  cart: [],
  plans: [],
  aiPlans: [],
  recentlyViewedIds: [],
};

export const SEED_USER_DATA_MAP: Record<string, UserDataBundle> = {
  'usr-aarav': {
    favourites: ['del-indie-courtyard', 'del-comedy-cellar', 'del-bowling-social'],
    compareIds: [],
    cart: [],
    plans: SEED_USER_PLANS,
    aiPlans: [],
    recentlyViewedIds: [],
  },
  guest: {
    favourites: [],
    compareIds: [],
    cart: [],
    plans: [],
    aiPlans: [],
    recentlyViewedIds: [],
  },
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function clearAllAppStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key === STORAGE_KEYS.THEME) return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  });
}
