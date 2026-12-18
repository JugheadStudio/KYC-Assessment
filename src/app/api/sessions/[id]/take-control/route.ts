import { z } from 'zod';
import { NextRequest } from 'next/server';
import { ok, route } from '@/server/http';
import { saveSession } from '@/server/sessions';
import { authed, body, type RouteContext } from '@/server/route-utils';

export const dynamic = 'force-dynamic';

/** "Continue here instead": the caller's device becomes the one driving the journey. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  const { device } = await body(request, z.object({ device: z.enum(['desktop', 'phone']) }));
  session.controller = device;
  await saveSession(session);
  return ok({ controller: device });
});
