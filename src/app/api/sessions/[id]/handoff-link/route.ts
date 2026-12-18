import { NextRequest } from 'next/server';
import { ok, route } from '@/server/http';
import { issueLinkSecret, saveSession } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';

export const dynamic = 'force-dynamic';

/** Computer side: a one-time secret that goes into the QR code, in the URL fragment. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  const secret = issueLinkSecret(session);
  await saveSession(session);
  return ok({ secret });
});
