import { NextRequest } from 'next/server';
import { ok, route } from '@/server/http';
import { snapshot } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';

export const dynamic = 'force-dynamic';

/** Everything captured so far, so a second device can pick up where the first stopped. */
export const GET = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  return ok(await snapshot(session));
});
