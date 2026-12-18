import { z } from 'zod';
import { NextRequest } from 'next/server';
import { ok, route, latency } from '@/server/http';
import { createSession } from '@/server/sessions';
import { body } from '@/server/route-utils';
import type { CreateSessionResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Session creation. */
export const POST = route(async (request: NextRequest) => {
  const { demo, device } = await body(
    request,
    z.object({ demo: z.array(z.string()).max(10).default([]), device: z.enum(['desktop', 'phone']).default('desktop') }),
  );
  await latency();
  const { id, token } = await createSession(demo, device);
  return ok<CreateSessionResponse>({ sessionId: id, token });
});
