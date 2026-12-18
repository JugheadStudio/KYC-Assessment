import { NextRequest } from 'next/server';
import { ok, route, latency } from '@/server/http';
import { markSubmitted, saveSession, summarise } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';

export const dynamic = 'force-dynamic';

/** Submit for verification. Final authenticity checks then run "in the background". */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  await latency();
  markSubmitted(session);
  await saveSession(session);
  return ok(summarise(session));
});
