import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key && url.startsWith('https://'));
// Read this before createClient, which removes the tokens from the address bar.
// Invite and password-reset links both need the person to choose a password.
export const passwordLink = window.location.hash.match(/[#&]type=(invite|recovery)(&|$)/)?.[1];
export const supabase = configured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
