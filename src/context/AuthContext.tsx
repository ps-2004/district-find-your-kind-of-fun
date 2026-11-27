import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UserAccount, UserProfile } from '../types';
import {
  DEFAULT_GUEST_PROFILE,
  hashLocalPassword,
  loadFromStorage,
  saveToStorage,
  SEED_USERS,
  STORAGE_KEYS,
} from '../utils/storage';

interface AuthResult {
  ok: boolean;
  error?: string;
  user?: UserAccount;
}

interface AuthContextValue {
  users: UserAccount[];
  currentUser: UserAccount | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (params: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<AuthResult>;
  logout: () => void;
  updateCurrentUserProfile: (updates: Partial<UserProfile>) => void;
  updateUserStatus: (userId: string, status: 'Active' | 'Inactive') => void;
  resetAuthData: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AVATAR_COLORS = ['#6C47FF', '#1F6B48', '#2563EB', '#9333EA', '#0D9488', '#141413'];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Persisted user accounts remain in localStorage across refreshes
  const [users, setUsers] = useState<UserAccount[]>(() => {
    const stored = loadFromStorage<UserAccount[]>(STORAGE_KEYS.USERS, []);
    if (stored.length > 0) {
      const emails = new Set(stored.map((u) => u.email.toLowerCase()));
      const missingSeeds = SEED_USERS.filter((s) => !emails.has(s.email.toLowerCase()));
      return missingSeeds.length > 0 ? [...stored, ...missingSeeds] : stored;
    }
    return SEED_USERS;
  });

  // Active authentication session is strictly in-memory:
  // Always initializes to null (isAuthenticated = false, currentUser = null) on every load/refresh.
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

  // Clear any legacy persisted session keys on startup so no auto-login can ever occur
  useEffect(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      window.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.USERS, users);
  }, [users]);

  const currentUser = useMemo(
    () => (sessionUserId ? users.find((u) => u.id === sessionUserId) ?? null : null),
    [users, sessionUserId]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      await new Promise((r) => window.setTimeout(r, 240));

      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        return { ok: false, error: 'Please enter both your email and password.' };
      }

      const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!found) {
        return { ok: false, error: 'No account found with that email address.' };
      }
      if (found.status === 'Inactive') {
        return { ok: false, error: 'This account is currently paused. Contact an administrator.' };
      }
      if (found.passwordDigest !== hashLocalPassword(password)) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }

      // Store session strictly in React state (never persisted to localStorage/sessionStorage)
      setSessionUserId(found.id);
      return { ok: true, user: found };
    },
    [users]
  );

  const signup = useCallback(
    async (params: {
      name: string;
      email: string;
      phone?: string;
      password: string;
    }): Promise<AuthResult> => {
      await new Promise((r) => window.setTimeout(r, 260));

      const normalizedEmail = params.email.trim().toLowerCase();
      const trimmedName = params.name.trim();

      if (!trimmedName || trimmedName.length < 2) {
        return { ok: false, error: 'Please enter your full name.' };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'An account with this email already exists. Please sign in.' };
      }
      if (params.password.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters long.' };
      }

      const avatarColor = AVATAR_COLORS[users.length % AVATAR_COLORS.length];
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        phone: params.phone?.trim() || '',
        role: 'user',
        passwordDigest: hashLocalPassword(params.password),
        avatarColor,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Active',
        profile: {
          ...DEFAULT_GUEST_PROFILE,
          name: trimmedName,
          email: normalizedEmail,
          phone: params.phone?.trim() || '',
          avatarColor,
        },
      };

      setUsers((prev) => [newUser, ...prev]);
      setSessionUserId(newUser.id);

      return { ok: true, user: newUser };
    },
    [users]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      window.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    } catch {
      // Ignore
    }
  }, []);

  const updateCurrentUserProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      if (!sessionUserId) return;
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== sessionUserId) return u;
          const mergedProfile: UserProfile = {
            ...u.profile,
            ...updates,
            notifications: updates.notifications
              ? { ...u.profile.notifications, ...updates.notifications }
              : u.profile.notifications,
          };
          return {
            ...u,
            name: mergedProfile.name,
            phone: mergedProfile.phone,
            avatarColor: mergedProfile.avatarColor,
            avatarUrl: mergedProfile.avatarUrl,
            profile: mergedProfile,
          };
        })
      );
    },
    [sessionUserId]
  );

  const updateUserStatus = useCallback((userId: string, status: 'Active' | 'Inactive') => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
  }, []);

  const resetAuthData = useCallback(() => {
    setUsers(SEED_USERS);
    if (sessionUserId !== 'usr-admin') {
      setSessionUserId(null);
    }
  }, [sessionUserId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      users,
      currentUser,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      login,
      signup,
      logout,
      updateCurrentUserProfile,
      updateUserStatus,
      resetAuthData,
    }),
    [
      users,
      currentUser,
      login,
      signup,
      logout,
      updateCurrentUserProfile,
      updateUserStatus,
      resetAuthData,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
