import { NextRequest } from 'next/server';
import { HttpError, ok, route, latency } from '@/server/http';
import { mockFaceMatch, saveSession } from '@/server/sessions';
import { authed, type RouteContext } from '@/server/route-utils';
import type { FaceMatchResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Mocked face match. A real service would compare the selfie with the portrait on the document. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  if (!session.hasSelfie) throw new HttpError('bad_request', 'Take a selfie first');
  await latency(1800, 2600);
  const result = mockFaceMatch(session);
  session.faceMatched = result.matched;
  await saveSession(session);
  return ok<FaceMatchResponse>(result);
});
