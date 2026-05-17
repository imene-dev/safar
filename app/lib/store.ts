"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";

export type Ticket = {
  id: string;
  label: string;
  price: number;
  purchasedAt: number;
  expiresAt: number;
  method: string;
  code: string;
};

export type SavedPlace = {
  id: string;
  name: string;
  type: string;
  icon: string;
  lat: number;
  lng: number;
};

export type State = {
  walletBalance: number;
  tickets: Ticket[];
  savedPlaces: SavedPlace[];
  alertsRead: string[];
  language: "fr" | "ar";
  user: { name: string; email: string; premium: boolean };
  /** Set to true when the user is authenticated via Supabase */
  isAuthenticated: boolean;
  /** Supabase user id (uuid) */
  supabaseUserId: string | null;
};

const DEFAULT: State = {
  walletBalance: 0,
  tickets: [],
  savedPlaces: [
    { id: "usto", name: "USTO", type: "Tram", icon: "🏫", lat: 35.6978, lng: -0.6297 },
    { id: "esenia", name: "Es-Sénia", type: "Terminus", icon: "🚃", lat: 35.6522, lng: -0.6198 },
    { id: "aeroport", name: "Aéroport", type: "Bus 34", icon: "✈️", lat: 35.6239, lng: -0.6213 },
  ],
  alertsRead: [],
  language: "fr",
  user: { name: "Safar", email: "user@safar.dz", premium: true },
  isAuthenticated: false,
  supabaseUserId: null,
};

const KEY = "safar_state_v1";
let state: State = DEFAULT;
let hydrated = false;
const listeners = new Set<() => void>();

function load(): State {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT;
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

function emit() {
  listeners.forEach((l) => l());
}

function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const delta = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...delta };
  persist();
  emit();
}

const subscribe = (cb: () => void) => {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    state = load();
    queueMicrotask(emit);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(DEFAULT)
  );
}

export const actions = {
  /** Set the authenticated user from Supabase */
  setAuthUser: (supabaseUser: { id: string; email: string; user_metadata?: { full_name?: string } }) =>
    set({
      isAuthenticated: true,
      supabaseUserId: supabaseUser.id,
      user: {
        name: supabaseUser.user_metadata?.full_name || supabaseUser.email.split("@")[0],
        email: supabaseUser.email,
        premium: false,
      },
    }),
  /** Clear auth state on logout */
  clearAuth: () =>
    set({
      isAuthenticated: false,
      supabaseUserId: null,
      user: { name: "", email: "", premium: false },
    }),
  recharge: (amount: number) => set((s) => ({ walletBalance: s.walletBalance + amount })),
  deduct: (amount: number) => set((s) => ({ walletBalance: Math.max(0, s.walletBalance - amount) })),
  addTicket: (t: Ticket) => set((s) => ({ tickets: [t, ...s.tickets] })),
  removeTicket: (id: string) => set((s) => ({ tickets: s.tickets.filter((t) => t.id !== id) })),
  addPlace: (p: SavedPlace) => set((s) => ({ savedPlaces: [...s.savedPlaces, p] })),
  removePlace: (id: string) => set((s) => ({ savedPlaces: s.savedPlaces.filter((p) => p.id !== id) })),
  markAlertRead: (id: string) =>
    set((s) => (s.alertsRead.includes(id) ? {} : { alertsRead: [...s.alertsRead, id] })),
  setLanguage: (language: "fr" | "ar") => set({ language }),
  logout: () => {
    state = DEFAULT;
    persist();
    emit();
  },
};

