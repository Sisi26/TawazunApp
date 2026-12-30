import { admin, cors, json, requireUser } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  const user = await requireUser(req);
  if (!user) return json(req, 401, { error: 'auth' });
  const body = await req.json().catch(() => null);
  if (body?.confirm !== true) return json(req, 400, { error: 'confirm' });

  // Photos left by an earlier version in the meal-photos bucket, if it exists.
  const bucket = admin.storage.from('meal-photos');
  for (;;) {
    const { data: files, error } = await bucket.list(user.id, { limit: 100 });
    if (error || !files?.length) break;
    const { error: rmError } = await bucket.remove(files.map((f) => `${user.id}/${f.name}`));
    if (rmError) return json(req, 500, { error: 'photos' });
  }

  const rc = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (rc) await fetch(`https://api.revenuecat.com/v1/subscribers/${user.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${rc}` } }).catch(() => {});

  const { error } = await admin.auth.admin.deleteUser(user.id); // tables cascade
  if (error) return json(req, 500, { error: 'delete_failed' });
  return json(req, 200, { deleted: true });
});
