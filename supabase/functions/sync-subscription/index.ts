import { cors, json, requireUser, syncSubscription } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  const user = await requireUser(req);
  if (!user) return json(req, 401, { error: 'auth' });
  try {
    return json(req, 200, { subscribed: await syncSubscription(user.id) });
  } catch (e) {
    console.error('sync-subscription', e instanceof Error ? e.message : e);
    return json(req, 502, { error: 'sync_failed' });
  }
});
