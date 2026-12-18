import { z } from 'zod';
import { NextRequest } from 'next/server';
import { HttpError, ok, route, latency } from '@/server/http';
import { deleteImage, saveImage, saveSession, spendDemo } from '@/server/sessions';
import { authed, body, imageSchema, type RouteContext } from '@/server/route-utils';
import { DOC_TYPES, sidesFor, type DocumentUploadResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

const schema = z.object({
  docType: z.enum(DOC_TYPES),
  side: z.enum(['front', 'back']),
  image: imageSchema,
});

/** Document upload. Validation is a separate call so the two states stay separate in the UI. */
export const POST = route(async (request: NextRequest, routeContext: RouteContext) => {
  const session = await authed(request, routeContext);
  const input = await body(request, schema);
  if (!sidesFor(input.docType).includes(input.side)) throw new HttpError('bad_request', 'That document has no such side');
  await latency(500, 1100);
  if (spendDemo(session, 'uploadfail')) {
    await saveSession(session);
    throw new HttpError('upload_failed', 'The upload did not finish');
  }
  // Changing document type starts the documents over.
  if (session.docType && session.docType !== input.docType) {
    await Promise.all((['front', 'back'] as const).map((side) => deleteImage(session.id, side)));
    session.docs = {};
  }
  session.docType = input.docType;
  await saveImage(session.id, input.side, input.image);
  session.docs[input.side] = { validated: false };
  // Retaking a document invalidates everything that came after it.
  if (session.hasSelfie) await deleteImage(session.id, 'selfie');
  session.hasSelfie = false;
  session.faceMatched = false;
  await saveSession(session);
  return ok<DocumentUploadResponse>({ side: input.side });
});
