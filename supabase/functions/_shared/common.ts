import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Capacitor origins + local dev.
const ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost'];
export function cors(req: Request) {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
export const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });

export async function requireUser(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}

// Source of truth for subscriptions: ask RevenueCat, then store the result.
export async function syncSubscription(userId: string) {
  const key = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!key) throw new Error('REVENUECAT_SECRET_KEY missing');
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`RevenueCat ${res.status}`);
  const { subscriber } = await res.json();
  const ent = subscriber?.entitlements?.[Deno.env.get('REVENUECAT_ENTITLEMENT') ?? 'pro'];
  // A null expiry on an existing entitlement means lifetime access.
  const expires = ent ? (ent.grace_period_expires_date ?? ent.expires_date ?? '9999-01-01T00:00:00Z') : null;
  const { error } = await admin.from('subscriptions').upsert({
    user_id: userId, product_id: ent?.product_identifier ?? null, expires_at: expires, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  return !!expires && new Date(expires) > new Date();
}
