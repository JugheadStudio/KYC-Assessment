import { NextRequest } from 'next/server';
import { ok, route } from '@/server/http';
import { deleteSession, summarise } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';

export const dynamic = 'force-dynamic';

/** Session status retrieval. This is what the client polls. */
export const GET = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  return ok(summarise(session));
});

/** "Delete and exit" and session timeout both end up here. */
export const DELETE = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  await deleteSession(session.id);
  return ok({ deleted: true });
});

