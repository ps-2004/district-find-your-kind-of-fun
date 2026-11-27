export type City = 'Delhi' | 'Chandigarh' | 'Mumbai' | 'Bengaluru' | 'Pune';

export type Category =
  | 'Comedy'
  | 'Music'
  | 'Nightlife'
  | 'Food'
  | 'Workshops'
  | 'Sports'
  | 'Adventure'
  | 'Movies'
  | 'Art and culture'
  | 'Date ideas';

export type GroupType = 'Friends' | 'Couple' | 'Solo' | 'Family';

export type DateBucket = 'today' | 'weekend' | 'week';

export type ExperienceType = 'Indoor' | 'Outdoor' | 'Live Event' | 'Hands-on' | 'Social';

export type ExperienceStatus = 'Available' | 'Sold Out' | 'Paused';

export type BookingStatus = 'Confirmed' | 'Completed' | 'Cancelled';

export type UserRole = 'user' | 'admin';

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Experience {
  id: string;
  title: string;
  shortTagline: string;
  category: Category;
  description: string;
  image: string;
  gallery: string[];
  city: City;
  location: string;
  venueName: string;
  venueAddress: string;
  distance: number;
  price: number;
  rating: number;
  reviewCount: number;
  date: string;
  availableDates: string[];
  dateBucket: DateBucket;
  isoDate: string;
  time: string;
  availableTimes: string[];
  duration: string;
  experienceType: ExperienceType;
  indoorOutdoor: 'Indoor' | 'Outdoor' | 'Both';
  groupSizeLabel: string;
  status: ExperienceStatus;
  highlights: string[];
  inclusions: string[];
  importantInfo: string[];
  cancellationPolicy: string;
  suitableFor: GroupType[];
  popularity: number;
  studentPopular: boolean;
  trending: boolean;
  faqs: FAQItem[];
}

export interface FilterState {
  query: string;
  city: City | 'All';
  category: Category | 'All';
  maxPrice: number;
  dateBucket: DateBucket | 'all';
  maxDistance: number;
  experienceType: ExperienceType | 'All';
  groupType: GroupType | 'All';
  sortBy: 'recommended' | 'price-asc' | 'price-desc' | 'popular' | 'nearest';
}

export interface GroupPlan {
  id: string;
  name: string;
  outingDate: string;
  groupType: GroupType;
  groupSize: number;
  budgetPerPerson: number;
  experienceIds: string[];
  preferredExperienceId: string | null;
  votes: Record<string, number>;
  userVotedIds: string[];
  notes: string;
  createdAt: string;
}

export interface AIItineraryStop {
  order: number;
  timeSlot: string;
  experienceId: string;
  whyRecommended: string;
  suggestedTiming: string;
}

export interface SavedAIPlan {
  id: string;
  title: string;
  summary: string;
  city: string;
  date: string;
  budgetPerPerson: number;
  groupSize: number;
  occasion: string;
  estimatedCostPerPerson: number;
  totalEstimatedGroupBudget: number;
  stops: AIItineraryStop[];
  travelConsiderations: string[];
  alternativeIds: string[];
  source: 'openrouter' | 'local-fallback';
  createdAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  experienceId: string;
  experienceTitle: string;
  experienceImage: string;
  category: Category;
  city: City;
  venueName: string;
  location: string;
  date: string;
  isoDate: string;
  time: string;
  ticketCount: number;
  pricePerTicket: number;
  convenienceFee: number;
  gstAmount: number;
  totalAmount: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  bookedAt: string;
  status: BookingStatus;
}

export interface NotificationSettings {
  bookingReminders: boolean;
  weekendPicks: boolean;
  groupUpdates: boolean;
  priceAlerts: boolean;
}

export interface UserProfile {
  name: string;
  age: number;
  occupation: string;
  email: string;
  phone: string;
  avatarColor: string;
  avatarUrl?: string;
  city: City;
  preferredCategories: Category[];
  budgetMax: number;
  preferredGroupType: GroupType;
  notifications: NotificationSettings;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordDigest: string;
  avatarColor: string;
  avatarUrl?: string;
  createdAt: string;
  status: 'Active' | 'Inactive';
  profile: UserProfile;
}

export interface CartItem {
  id: string;
  experienceId: string;
  date: string;
  isoDate: string;
  time: string;
  ticketCount: number;
  addedAt: string;
  stepReached?: number;
}

export interface UserDataBundle {
  favourites: string[];
  compareIds: string[];
  cart: CartItem[];
  plans: GroupPlan[];
  aiPlans: SavedAIPlan[];
  recentlyViewedIds: string[];
}

export interface ToastMessage {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
