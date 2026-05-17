"use client";

import { createBrowserClient } from "@supabase/ssr";

function getEnv() {
  const url = typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !key) {
    console.warn(
      "⚠️ Supabase env vars missing. URL:", !!url, "Key:", !!key,
      "\n   NEXT_PUBLIC_SUPABASE_URL =", process?.env?.NEXT_PUBLIC_SUPABASE_URL,
      "\n   NEXT_PUBLIC_SUPABASE_ANON_KEY =", process?.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return { url, key };
}

let client: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Returns the Supabase browser client.
 * During SSR (server-side rendering) this returns null.
 * Callers MUST handle the null case.
 */
export function getSupabaseClient() {
  if (client) return client;
  const { url, key } = getEnv();
  if (!url || !key) {
    // During SSR (typeof window === "undefined") or missing env vars
    return null;
  }
  client = createBrowserClient(url, key);
  return client;
}

export type Profile = {
  id: string;
  name: string;
  email: string;
  premium: boolean;
  avatar_url: string | null;
  created_at: string;
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data } = await sb
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return data;
}

export async function createProfile(profile: Profile) {
  try {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { error } = await sb.from("profiles").upsert(profile, {
      onConflict: "id",
    });
    if (error) {
      // Profiles table may not exist in Supabase — this is non-critical
      console.warn("Profile upsert skipped (table may not exist):", error?.message || error);
    }
  } catch (e) {
    console.warn("createProfile error (non-blocking):", e);
  }
}

