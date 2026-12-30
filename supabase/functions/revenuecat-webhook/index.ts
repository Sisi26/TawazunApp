// The event is only a hint: the state is re-read from RevenueCat for every affected user.
import { admin, syncSubscription } from '../_shared/common.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const secret = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');
  if (!secret || req.headers.get('authorization') !== secret) return new Response('unauthorized', { status: 401 });
  const event = (await req.json().catch(() => null))?.event;
  if (!event) return new Response('bad request', { status: 400 });

  const ids = new Set<string>(
    [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? []), ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])]
      .filter((id) => typeof id === 'string' && UUID.test(id)),
  );
  try {
    for (const id of ids) {
      const { data } = await admin.auth.admin.getUserById(id);
      if (data?.user) await syncSubscription(id);
    }
  } catch (e) {
    console.error('webhook', e instanceof Error ? e.message : e);
    return new Response('retry', { status: 500 }); // RevenueCat retries
  }
  return new Response('ok');
});
