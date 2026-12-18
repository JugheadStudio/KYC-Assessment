import { NextRequest } from 'next/server';
import { ok, route, latency } from '@/server/http';
import { createHandoffCode } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';
import type { HandoffCodeResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Phone side of "continue on a computer": a 6-digit, single-use, 5 minute code. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  await latency(200, 400);
  return ok<HandoffCodeResponse>(await createHandoffCode(session));
});
