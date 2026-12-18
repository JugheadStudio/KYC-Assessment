import { z } from 'zod';
import { NextRequest } from 'next/server';
import { ok, route, latency } from '@/server/http';
import { consumeLinkSecret, issueToken, loadSessionUnauthenticated, saveSession } from '@/server/sessions';
import { body, type RouteContext } from '@/server/route-utils';
import type { RedeemResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** The phone opens the QR link and trades the one-time secret for its own token. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const { id } = await routeContext.params;
  const { secret } = await body(request, z.object({ secret: z.string().min(8).max(64) }));
  await latency(200, 450);
  const session = await loadSessionUnauthenticated(id);
  consumeLinkSecret(session, secret);
  const token = issueToken(session, 'phone');
  session.phoneConnected = true;
  session.controller = 'phone';
  await saveSession(session);
  return ok<RedeemResponse>({ sessionId: id, token });
});
