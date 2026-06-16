"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/auth-helpers-nextjs";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// ─── Context ────────────────────────────────────────────────────────────────

const SupabaseContext = createContext<SupabaseClient | null>(null);

// ─── Provider ───────────────────────────────────────────────────────────────

export default function SupabaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [supabaseClient] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  return (
    <SupabaseContext.Provider value={supabaseClient}>
      {children}
    </SupabaseContext.Provider>
  );
}

// ─── Hooks ──────────────────────────────────────────────────────────────────

/** Returns the Supabase client instance */
export function useSupabase(): SupabaseClient {
  const ctx = useContext(SupabaseContext);
  if (!ctx) throw new Error("useSupabase must be used within a SupabaseProvider");
  return ctx;
}

/** Drop-in replacement for useSupabaseClient() from auth-helpers-react */
export function useSupabaseClient(): SupabaseClient {
  return useSupabase();
}

/** Drop-in replacement for useUser() from auth-helpers-react */
export function useUser(): User | null {
  const supabase = useSupabase();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Hydrate from existing session immediately
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Keep in sync with auth state changes (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  return user;
}