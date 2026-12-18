import { z } from 'zod';
import { NextRequest } from 'next/server';
import { ok, route, latency } from '@/server/http';
import { redeemCode } from '@/server/sessions';
import { body, clientKey } from '@/server/route-utils';
import type { RedeemResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Computer side of "continue from mobile": swap a code for a token. */
export const POST = route(async (request: NextRequest) => {
  const { code } = await body(request, z.object({ code: z.string().regex(/^\d{6}$/) }));
  await latency(300, 600);
  const { session, token } = await redeemCode(code, clientKey(request));
  return ok<RedeemResponse>({ sessionId: session.id, token });
});
