import { z } from 'zod';
import { NextRequest } from 'next/server';
import { HttpError, ok, route, latency } from '@/server/http';
import { saveImage, saveSession } from '@/server/sessions';
import { authed, body, imageSchema, type RouteContext } from '@/server/route-utils';
import { sidesFor } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  const { image } = await body(request, z.object({ image: imageSchema }));
  if (!session.docType || !sidesFor(session.docType).every((s) => session.docs[s]?.validated)) {
    throw new HttpError('bad_request', 'Capture your ID first');
  }
  await latency(500, 1000);
  await saveImage(session.id, 'selfie', image);
  session.hasSelfie = true;
  session.faceMatched = false;
  await saveSession(session);
  return ok({ received: true });
});
