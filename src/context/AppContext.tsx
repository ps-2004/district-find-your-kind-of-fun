import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EXPERIENCES as SEED_EXPERIENCES } from '../data/experiences';
import {
  Booking,
  BookingStatus,
  CartItem,
  City,
  Experience,
  FilterState,
  GroupPlan,
  GroupType,
  SavedAIPlan,
  ToastMessage,
  UserDataBundle,
  UserProfile,
} from '../types';
import { DEFAULT_FILTERS } from '../utils/filtering';
import { applyLiveDates } from '../utils/liveDates';
import {
  clearAllAppStorage,
  DEFAULT_GUEST_PROFILE,
  EMPTY_USER_BUNDLE,
  loadFromStorage,
  saveToStorage,
  SEED_BOOKINGS,
  SEED_USER_DATA_MAP,
  STORAGE_KEYS,
} from '../utils/storage';
import { useAuth } from './AuthContext';

interface AppContextValue {
  experiences: Experience[];
  profile: UserProfile;
  selectedCity: City | 'All';
  setSelectedCity: (city: City | 'All') => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: (keepCity?: boolean) => void;

  // Admin Experience CRUD
  addExperience: (exp: Omit<Experience, 'id'>) => Experience;
  updateExperience: (id: string, updates: Partial<Experience>) => void;
  deleteExperience: (id: string) => void;

  // Favourites (per-user)
  favourites: string[];
  toggleFavourite: (id: string) => void;
  isFavourite: (id: string) => boolean;

  // Compare / Shortlist (max 3, per-user)
  compareIds: string[];
  toggleCompare: (id: string) => { added: boolean; limitReached?: boolean };
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  isCompared: (id: string) => boolean;

  // Cart (per-user pending / in-progress bookings)
  cart: CartItem[];
  upsertCartItem: (
    item: {
      experienceId: string;
      date: string;
      isoDate: string;
      time: string;
      ticketCount: number;
      stepReached?: number;
    },
    options?: { silent?: boolean }
  ) => void;
  updateCartItemQuantity: (cartItemId: string, ticketCount: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  isInCart: (experienceId: string) => boolean;

  // Group plans (per-user with group size, budget, voting)
  plans: GroupPlan[];
  createPlan: (params: {
    name: string;
    outingDate: string;
    groupType: GroupType;
    groupSize?: number;
    budgetPerPerson?: number;
    notes?: string;
    experienceIds?: string[];
  }) => GroupPlan;
  updatePlan: (planId: string, updates: Partial<GroupPlan>) => void;
  deletePlan: (planId: string) => void;
  addExperienceToPlan: (planId: string, experienceId: string) => void;
  removeExperienceFromPlan: (planId: string, experienceId: string) => void;
  setPreferredPlanExperience: (planId: string, experienceId: string) => void;
  toggleVotePlanExperience: (planId: string, experienceId: string) => void;
  updatePlanNotes: (planId: string, notes: string) => void;

  // Saved AI Plans (per-user)
  aiPlans: SavedAIPlan[];
  saveAIPlan: (plan: Omit<SavedAIPlan, 'id' | 'createdAt'>) => SavedAIPlan;
  deleteAIPlan: (planId: string) => void;

  // Bookings (allBookings for admin, bookings scoped to active user)
  allBookings: Booking[];
  bookings: Booking[];
  createBooking: (booking: Omit<Booking, 'id' | 'userId' | 'bookedAt' | 'status'>) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  cancelBooking: (bookingId: string) => void;

  // Recently viewed (per-user)
  recentlyViewedIds: string[];
  recordRecentlyViewed: (id: string) => void;
  clearRecentlyViewed: () => void;

  // Plan picker modal helper
  planModalExperienceId: string | null;
  openAddToPlanModal: (experienceId: string) => void;
  closeAddToPlanModal: () => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, actionLabel?: string, onAction?: () => void) => void;
  dismissToast: (id: string) => void;

  // Global reset (for admin settings)
  resetAllApplicationData: () => void;
  getExperienceById: (id: string) => Experience | undefined;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, updateCurrentUserProfile, resetAuthData } = useAuth();
  const activeOwnerKey = currentUser?.id ?? 'guest';

  // Persisted catalog (editable by Admin)
  const [experiences, setExperiences] = useState<Experience[]>(() =>
    loadFromStorage<Experience[]>(STORAGE_KEYS.EXPERIENCES, SEED_EXPERIENCES)
  );

  // Persisted bookings across all users (visible in Admin Dashboard)
  const [allBookings, setAllBookings] = useState<Booking[]>(() =>
    loadFromStorage<Booking[]>(STORAGE_KEYS.BOOKINGS, SEED_BOOKINGS)
  );

  // Per-user data map so logging out preserves user data
  const [userDataMap, setUserDataMap] = useState<Record<string, UserDataBundle>>(() => {
    const loaded = loadFromStorage<Record<string, UserDataBundle>>(
      STORAGE_KEYS.USER_DATA_MAP,
      SEED_USER_DATA_MAP
    );
    try {
      const cleanedFlag = 'district_compare_cleaned_v1';
      if (!window.localStorage.getItem(cleanedFlag)) {
        window.localStorage.setItem(cleanedFlag, '1');
        const next: Record<string, UserDataBundle> = {};
        for (const [key, bundle] of Object.entries(loaded)) {
          const isOldSeedPair =
            bundle.compareIds.length === 2 &&
            bundle.compareIds[0] === 'del-comedy-cellar' &&
            bundle.compareIds[1] === 'del-indie-courtyard';
          next[key] = isOldSeedPair ? { ...bundle, compareIds: [] } : bundle;
        }
        return next;
      }
    } catch {
      // Ignore storage errors
    }
    return loaded;
  });

  const [guestProfile, setGuestProfile] = useState<UserProfile>(DEFAULT_GUEST_PROFILE);

  const profile = currentUser ? currentUser.profile : guestProfile;

  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    city: profile.city,
  }));

  // Keep city filter aligned when user signs in
  useEffect(() => {
    if (currentUser?.profile.city) {
      setFilters((prev) => ({ ...prev, city: currentUser.profile.city }));
    }
  }, [currentUser?.id]);

  const [planModalExperienceId, setPlanModalExperienceId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => saveToStorage(STORAGE_KEYS.EXPERIENCES, experiences), [experiences]);
  useEffect(() => saveToStorage(STORAGE_KEYS.BOOKINGS, allBookings), [allBookings]);
  useEffect(() => saveToStorage(STORAGE_KEYS.USER_DATA_MAP, userDataMap), [userDataMap]);

  const activeBundle = useMemo<UserDataBundle>(
    () => userDataMap[activeOwnerKey] ?? EMPTY_USER_BUNDLE,
    [userDataMap, activeOwnerKey]
  );

  const updateActiveBundle = useCallback(
    (updater: (prev: UserDataBundle) => UserDataBundle) => {
      setUserDataMap((map) => {
        const current = map[activeOwnerKey] ?? EMPTY_USER_BUNDLE;
        return { ...map, [activeOwnerKey]: updater(current) };
      });
    },
    [activeOwnerKey]
  );

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, actionLabel, onAction }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Re-anchor catalog dates to the real current date (see utils/liveDates.ts)
  const todayKey = new Date().toDateString();
  const liveExperiences = useMemo(
    () => applyLiveDates(experiences),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [experiences, todayKey]
  );

  const getExperienceById = useCallback(
    (id: string) => liveExperiences.find((exp) => exp.id === id),
    [liveExperiences]
  );

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      if (currentUser) {
        updateCurrentUserProfile(updates);
      } else {
        setGuestProfile((prev) => ({ ...prev, ...updates }));
      }
      if (updates.city) {
        setFilters((f) => ({ ...f, city: updates.city! }));
      }
    },
    [currentUser, updateCurrentUserProfile]
  );

  const selectedCity = filters.city;

  const setSelectedCity = useCallback(
    (city: City | 'All') => {
      setFilters((prev) => ({ ...prev, city }));
      if (city !== 'All') {
        if (currentUser) {
          updateCurrentUserProfile({ city });
        } else {
          setGuestProfile((prev) => ({ ...prev, city }));
        }
      }
      showToast(city === 'All' ? 'Showing experiences across all 5 cities' : `Switched city to ${city}`);
    },
    [currentUser, updateCurrentUserProfile, showToast]
  );

  const resetFilters = useCallback(
    (keepCity = true) => {
      setFilters((prev) => ({
        ...DEFAULT_FILTERS,
        city: keepCity ? prev.city : profile.city,
      }));
    },
    [profile.city]
  );

  // Admin CRUD for experiences
  const addExperience = useCallback(
    (expInput: Omit<Experience, 'id'>): Experience => {
      const slug = expInput.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 28);
      const created: Experience = {
        ...expInput,
        id: `${expInput.city.slice(0, 3).toLowerCase()}-${slug}-${Date.now().toString().slice(-4)}`,
      };
      setExperiences((prev) => [created, ...prev]);
      showToast(`Added "${created.title}" to catalog`);
      return created;
    },
    [showToast]
  );

  const updateExperience = useCallback(
    (id: string, updates: Partial<Experience>) => {
      setExperiences((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
      showToast('Updated experience details');
    },
    [showToast]
  );

  const deleteExperience = useCallback(
    (id: string) => {
      setExperiences((prev) => prev.filter((e) => e.id !== id));
      showToast('Deleted experience from catalog');
    },
    [showToast]
  );

  // Favourites
  const favourites = activeBundle.favourites;

  const toggleFavourite = useCallback(
    (id: string) => {
      const exp = getExperienceById(id);
      updateActiveBundle((prev) => {
        const exists = prev.favourites.includes(id);
        if (exists) {
          showToast(`Removed "${exp?.title ?? 'experience'}" from Saved`);
          return { ...prev, favourites: prev.favourites.filter((item) => item !== id) };
        }
        showToast(`Saved "${exp?.title ?? 'experience'}"`);
        return { ...prev, favourites: [id, ...prev.favourites] };
      });
    },
    [getExperienceById, showToast, updateActiveBundle]
  );

  const isFavourite = useCallback((id: string) => favourites.includes(id), [favourites]);

  // Compare
  const compareIds = activeBundle.compareIds;

  const toggleCompare = useCallback(
    (id: string): { added: boolean; limitReached?: boolean } => {
      const exp = getExperienceById(id);
      if (compareIds.includes(id)) {
        updateActiveBundle((prev) => ({
          ...prev,
          compareIds: prev.compareIds.filter((item) => item !== id),
        }));
        showToast(`Removed "${exp?.title ?? 'option'}" from Compare`);
        return { added: false };
      }
      if (compareIds.length >= 3) {
        showToast('You can compare up to 3 experiences at once. Remove one in Compare first.');
        return { added: false, limitReached: true };
      }
      updateActiveBundle((prev) => ({
        ...prev,
        compareIds: [...prev.compareIds, id],
      }));
      showToast(`Added "${exp?.title ?? 'option'}" to Compare (${compareIds.length + 1}/3)`);
      return { added: true };
    },
    [compareIds, getExperienceById, showToast, updateActiveBundle]
  );

  const removeFromCompare = useCallback(
    (id: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        compareIds: prev.compareIds.filter((item) => item !== id),
      }));
    },
    [updateActiveBundle]
  );

  const clearCompare = useCallback(() => {
    updateActiveBundle((prev) => ({ ...prev, compareIds: [] }));
    showToast('Cleared comparison list');
  }, [showToast, updateActiveBundle]);

  const isCompared = useCallback((id: string) => compareIds.includes(id), [compareIds]);

  // Cart (per-user pending / unfinished bookings)
  const cart = activeBundle.cart ?? [];

  const upsertCartItem = useCallback(
    (
      item: {
        experienceId: string;
        date: string;
        isoDate: string;
        time: string;
        ticketCount: number;
        stepReached?: number;
      },
      options?: { silent?: boolean }
    ) => {
      const exp = getExperienceById(item.experienceId);
      const qty = Math.max(1, Math.min(10, item.ticketCount));
      updateActiveBundle((prev) => {
        const currentCart = prev.cart ?? [];
        const existingIndex = currentCart.findIndex(
          (c) => c.experienceId === item.experienceId
        );
        if (existingIndex >= 0) {
          const existing = currentCart[existingIndex];
          // Avoid unnecessary state churn if identical
          if (
            existing.date === item.date &&
            existing.time === item.time &&
            existing.ticketCount === qty &&
            existing.stepReached === (item.stepReached ?? existing.stepReached)
          ) {
            return prev;
          }
          const updated = [...currentCart];
          updated[existingIndex] = {
            ...existing,
            date: item.date,
            isoDate: item.isoDate,
            time: item.time,
            ticketCount: qty,
            stepReached: item.stepReached ?? existing.stepReached,
          };
          return { ...prev, cart: updated };
        }
        const created: CartItem = {
          id: `cart-${item.experienceId}-${Date.now()}`,
          experienceId: item.experienceId,
          date: item.date,
          isoDate: item.isoDate,
          time: item.time,
          ticketCount: qty,
          addedAt: new Date().toISOString(),
          stepReached: item.stepReached ?? 1,
        };
        return { ...prev, cart: [created, ...currentCart] };
      });
      if (!options?.silent) {
        showToast(`Added "${exp?.title ?? 'experience'}" to Cart`);
      }
    },
    [getExperienceById, showToast, updateActiveBundle]
  );

  const updateCartItemQuantity = useCallback(
    (cartItemId: string, ticketCount: number) => {
      const qty = Math.max(1, Math.min(10, ticketCount));
      updateActiveBundle((prev) => ({
        ...prev,
        cart: (prev.cart ?? []).map((item) =>
          item.id === cartItemId ? { ...item, ticketCount: qty } : item
        ),
      }));
    },
    [updateActiveBundle]
  );

  const removeFromCart = useCallback(
    (cartItemId: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        cart: (prev.cart ?? []).filter((item) => item.id !== cartItemId),
      }));
      showToast('Removed item from Cart');
    },
    [showToast, updateActiveBundle]
  );

  const clearCart = useCallback(() => {
    updateActiveBundle((prev) => ({ ...prev, cart: [] }));
    showToast('Cleared Cart');
  }, [showToast, updateActiveBundle]);

  const isInCart = useCallback(
    (experienceId: string) => cart.some((item) => item.experienceId === experienceId),
    [cart]
  );

  // Group plans
  const plans = activeBundle.plans;

  const createPlan = useCallback(
    (params: {
      name: string;
      outingDate: string;
      groupType: GroupType;
      groupSize?: number;
      budgetPerPerson?: number;
      notes?: string;
      experienceIds?: string[];
    }): GroupPlan => {
      const ids = params.experienceIds ?? [];
      const votes: Record<string, number> = {};
      ids.forEach((id) => {
        votes[id] = 1;
      });
      const newPlan: GroupPlan = {
        id: `plan-${Date.now()}`,
        name: params.name.trim() || 'Weekend Outing Plan',
        outingDate: params.outingDate.trim() || 'This Weekend',
        groupType: params.groupType,
        groupSize: Math.max(1, params.groupSize ?? 4),
        budgetPerPerson: Math.max(200, params.budgetPerPerson ?? 1000),
        experienceIds: ids,
        preferredExperienceId: ids[0] ?? null,
        votes,
        userVotedIds: ids.slice(0, 1),
        notes: (params.notes ?? '').trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      updateActiveBundle((prev) => ({ ...prev, plans: [newPlan, ...prev.plans] }));
      showToast(`Created plan "${newPlan.name}"`);
      return newPlan;
    },
    [showToast, updateActiveBundle]
  );

  const updatePlan = useCallback(
    (planId: string, updates: Partial<GroupPlan>) => {
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => (p.id === planId ? { ...p, ...updates } : p)),
      }));
    },
    [updateActiveBundle]
  );

  const deletePlan = useCallback(
    (planId: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.filter((p) => p.id !== planId),
      }));
      showToast('Deleted outing plan');
    },
    [showToast, updateActiveBundle]
  );

  const addExperienceToPlan = useCallback(
    (planId: string, experienceId: string) => {
      const exp = getExperienceById(experienceId);
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) => {
          if (plan.id !== planId || plan.experienceIds.includes(experienceId)) return plan;
          return {
            ...plan,
            experienceIds: [...plan.experienceIds, experienceId],
            preferredExperienceId: plan.preferredExperienceId ?? experienceId,
            votes: { ...(plan.votes ?? {}), [experienceId]: 1 },
          };
        }),
      }));
      showToast(`Added "${exp?.title ?? 'experience'}" to plan`);
    },
    [getExperienceById, showToast, updateActiveBundle]
  );

  const removeExperienceFromPlan = useCallback(
    (planId: string, experienceId: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) => {
          if (plan.id !== planId) return plan;
          const nextIds = plan.experienceIds.filter((id) => id !== experienceId);
          const nextVotes = { ...(plan.votes ?? {}) };
          delete nextVotes[experienceId];
          return {
            ...plan,
            experienceIds: nextIds,
            votes: nextVotes,
            userVotedIds: (plan.userVotedIds ?? []).filter((id) => id !== experienceId),
            preferredExperienceId:
              plan.preferredExperienceId === experienceId
                ? nextIds[0] ?? null
                : plan.preferredExperienceId,
          };
        }),
      }));
      showToast('Removed option from plan');
    },
    [showToast, updateActiveBundle]
  );

  const setPreferredPlanExperience = useCallback(
    (planId: string, experienceId: string) => {
      const exp = getExperienceById(experienceId);
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) =>
          plan.id === planId ? { ...plan, preferredExperienceId: experienceId } : plan
        ),
      }));
      showToast(`Selected "${exp?.title ?? 'experience'}" as group pick`);
    },
    [getExperienceById, showToast, updateActiveBundle]
  );

  const toggleVotePlanExperience = useCallback(
    (planId: string, experienceId: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) => {
          if (plan.id !== planId) return plan;
          const voted = (plan.userVotedIds ?? []).includes(experienceId);
          const currentCount = (plan.votes ?? {})[experienceId] ?? 0;
          const nextCount = voted ? Math.max(0, currentCount - 1) : currentCount + 1;
          const nextVotes = { ...(plan.votes ?? {}), [experienceId]: nextCount };
          const nextUserVoted = voted
            ? (plan.userVotedIds ?? []).filter((id) => id !== experienceId)
            : [...(plan.userVotedIds ?? []), experienceId];
          return {
            ...plan,
            votes: nextVotes,
            userVotedIds: nextUserVoted,
          };
        }),
      }));
    },
    [updateActiveBundle]
  );

  const updatePlanNotes = useCallback(
    (planId: string, notes: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) => (plan.id === planId ? { ...plan, notes } : plan)),
      }));
    },
    [updateActiveBundle]
  );

  // Saved AI Plans
  const aiPlans = activeBundle.aiPlans ?? [];

  const saveAIPlan = useCallback(
    (planInput: Omit<SavedAIPlan, 'id' | 'createdAt'>): SavedAIPlan => {
      const created: SavedAIPlan = {
        ...planInput,
        id: `ai-plan-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      updateActiveBundle((prev) => ({
        ...prev,
        aiPlans: [created, ...(prev.aiPlans ?? [])],
      }));
      showToast(`Saved "${created.title}" to My Plans`);
      return created;
    },
    [showToast, updateActiveBundle]
  );

  const deleteAIPlan = useCallback(
    (planId: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        aiPlans: (prev.aiPlans ?? []).filter((p) => p.id !== planId),
      }));
      showToast('Removed saved AI itinerary');
    },
    [showToast, updateActiveBundle]
  );

  // Bookings (filtered for active user)
  const bookings = useMemo(
    () => allBookings.filter((b) => b.userId === activeOwnerKey),
    [allBookings, activeOwnerKey]
  );

  const createBooking = useCallback(
    (bookingInput: Omit<Booking, 'id' | 'userId' | 'bookedAt' | 'status'>): Booking => {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const booking: Booking = {
        ...bookingInput,
        id: `DST-2026-${randomNum}`,
        userId: activeOwnerKey,
        bookedAt: new Date().toISOString().slice(0, 10),
        status: 'Confirmed',
      };
      setAllBookings((prev) => [booking, ...prev]);
      // Automatically remove this experience from the pending cart once confirmed
      updateActiveBundle((prev) => ({
        ...prev,
        cart: (prev.cart ?? []).filter((item) => item.experienceId !== bookingInput.experienceId),
      }));
      return booking;
    },
    [activeOwnerKey, updateActiveBundle]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      setAllBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
      showToast(`Booking ${bookingId} marked as ${status}`);
    },
    [showToast]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      updateBookingStatus(bookingId, 'Cancelled');
    },
    [updateBookingStatus]
  );

  // Recently viewed
  const recentlyViewedIds = activeBundle.recentlyViewedIds;

  const recordRecentlyViewed = useCallback(
    (id: string) => {
      updateActiveBundle((prev) => ({
        ...prev,
        recentlyViewedIds: [id, ...prev.recentlyViewedIds.filter((item) => item !== id)].slice(
          0,
          8
        ),
      }));
    },
    [updateActiveBundle]
  );

  const clearRecentlyViewed = useCallback(() => {
    updateActiveBundle((prev) => ({ ...prev, recentlyViewedIds: [] }));
    showToast('Cleared recently viewed history');
  }, [showToast, updateActiveBundle]);

  const openAddToPlanModal = useCallback((experienceId: string) => {
    setPlanModalExperienceId(experienceId);
  }, []);

  const closeAddToPlanModal = useCallback(() => {
    setPlanModalExperienceId(null);
  }, []);

  const resetAllApplicationData = useCallback(() => {
    clearAllAppStorage();
    setExperiences(SEED_EXPERIENCES);
    setAllBookings(SEED_BOOKINGS);
    setUserDataMap(SEED_USER_DATA_MAP);
    resetAuthData();
    setFilters({ ...DEFAULT_FILTERS, city: 'Delhi' });
    showToast('Application data restored to default state');
  }, [resetAuthData, showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      experiences: liveExperiences,
      profile,
      selectedCity,
      setSelectedCity,
      updateProfile,
      filters,
      setFilters,
      resetFilters,
      addExperience,
      updateExperience,
      deleteExperience,
      favourites,
      toggleFavourite,
      isFavourite,
      compareIds,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      isCompared,
      cart,
      upsertCartItem,
      updateCartItemQuantity,
      removeFromCart,
      clearCart,
      isInCart,
      plans,
      createPlan,
      updatePlan,
      deletePlan,
      addExperienceToPlan,
      removeExperienceFromPlan,
      setPreferredPlanExperience,
      toggleVotePlanExperience,
      updatePlanNotes,
      aiPlans,
      saveAIPlan,
      deleteAIPlan,
      allBookings,
      bookings,
      createBooking,
      updateBookingStatus,
      cancelBooking,
      recentlyViewedIds,
      recordRecentlyViewed,
      clearRecentlyViewed,
      planModalExperienceId,
      openAddToPlanModal,
      closeAddToPlanModal,
      toasts,
      showToast,
      dismissToast,
      resetAllApplicationData,
      getExperienceById,
    }),
    [
      liveExperiences,
      profile,
      selectedCity,
      setSelectedCity,
      updateProfile,
      filters,
      resetFilters,
      addExperience,
      updateExperience,
      deleteExperience,
      favourites,
      toggleFavourite,
      isFavourite,
      compareIds,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      isCompared,
      cart,
      upsertCartItem,
      updateCartItemQuantity,
      removeFromCart,
      clearCart,
      isInCart,
      plans,
      createPlan,
      updatePlan,
      deletePlan,
      addExperienceToPlan,
      removeExperienceFromPlan,
      setPreferredPlanExperience,
      toggleVotePlanExperience,
      updatePlanNotes,
      aiPlans,
      saveAIPlan,
      deleteAIPlan,
      allBookings,
      bookings,
      createBooking,
      updateBookingStatus,
      cancelBooking,
      recentlyViewedIds,
      recordRecentlyViewed,
      clearRecentlyViewed,
      planModalExperienceId,
      openAddToPlanModal,
      closeAddToPlanModal,
      toasts,
      showToast,
      dismissToast,
      resetAllApplicationData,
      getExperienceById,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}