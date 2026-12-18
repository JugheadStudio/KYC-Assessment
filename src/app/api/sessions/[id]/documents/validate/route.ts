import { z } from 'zod';
import { NextRequest } from 'next/server';
import { HttpError, ok, route, latency } from '@/server/http';
import { mockValidate, saveSession } from '@/server/sessions';
import { authed, body, type RouteContext } from '@/server/route-utils';
import type { DocumentValidationResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Mock document check: quality and expiry. No OCR here, by design. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  const { side } = await body(request, z.object({ side: z.enum(['front', 'back']) }));
  const doc = session.docs[side];
  if (!doc) throw new HttpError('bad_request', 'Upload the photo first');
  await latency(900, 1500);
  const result = mockValidate(session, side);
  doc.validated = result.ok;
  await saveSession(session);
  return ok<DocumentValidationResponse>(result);
});
