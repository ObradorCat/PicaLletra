"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseBaseUrl } from "./supabaseUrl";

/**
 * Client de Supabase per al navegador (només per entrar i sortir del compte).
 * Retorna null si encara no hi ha Supabase configurat: llavors la web funciona sense comptes.
 */
let client: SupabaseClient | null | undefined;

export function supabase(): SupabaseClient | null {
  if (client === undefined) {
    const url = supabaseBaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    client = url && key ? createClient(url, key) : null;
  }
  return client;
}

export const googleLoginEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";
