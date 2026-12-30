import { createClient } from '@supabase/supabase-js';
import { CONFIG, CONSENT_VERSION } from './config.js';

export const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

// In memory only. known=false until the server answers.
export const account = { user: null, known: false, subscribed: false, freeLeft: null };

const clearStatus = () => Object.assign(account, { known: false, subscribed: false, freeLeft: null });

export async function refreshStatus() {
  if (!account.user) { clearStatus(); return; }
  const uid = account.user.id;
  const { data, error } = await supabase.rpc('get_my_ai_status');
  if (account.user?.id !== uid) return; // user changed meanwhile
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) { clearStatus(); return; }
  Object.assign(account, { known: true, subscribed: !!row.subscribed, freeLeft: row.free_left });
}

export function watchAuth(onChange) {
  supabase.auth.onAuthStateChange((_event, session) => {
    const changed = session?.user?.id !== account.user?.id;
    account.user = session?.user ?? null;
    if (!account.user) clearStatus();
    // defer: calling supabase inside this callback can deadlock
    if (changed) setTimeout(() => onChange(account.user), 0);
  });
}

export async function callFunction(name, body, timeoutMs = 20000) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { status: 401, data: {} };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/${name}`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', apikey: CONFIG.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export const analyzeMeal = (imageBase64, lang) =>
  callFunction('analyze-meal', { imageBase64, mimeType: 'image/jpeg', lang, consentVersion: CONSENT_VERSION }, 45000);

// Email one-time code. The first sign-in also creates the account.
export const sendEmailCode = (email) => supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
export const verifyEmailCode = (email, token) => supabase.auth.verifyOtp({ email, token, type: 'email' });

// One row per user per local date; water_cups is left untouched.
export async function saveSteps(rows) {
  if (!account.user || !rows.length) return false;
  const { error } = await supabase.from('daily_logs').upsert(
    rows.map((r) => ({ user_id: account.user.id, log_date: r.date, steps: r.steps })),
    { onConflict: 'user_id,log_date' },
  );
  if (error) console.warn('daily_logs', error.code, error.message);
  return !error;
}
