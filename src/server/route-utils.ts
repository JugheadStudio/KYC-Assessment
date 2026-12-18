import 'server-only';
import type { NextRequest } from 'next/server';
import { z, type ZodType } from 'zod';
import { HttpError } from './http';
import { loadSession } from './sessions';

export type RouteContext = { params: Promise<{ id: string }> };

export const bearer = (request: NextRequest) => {
  const h = request.headers.get('authorization');
  return h?.startsWith('Bearer ') ? h.slice(7) : null;
};

/** Load the session named in the URL, checking the caller's bearer token. */
export async function authed(request: NextRequest, routeContext: RouteContext) {
  const { id } = await routeContext.params;
  return loadSession(id, bearer(request));
}

export async function body<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new HttpError('bad_request', 'The request was not valid');
  return parsed.data;
}

/** A compressed JPEG as a data URL. Capped so a client cannot fill the store, and so one write stays under the store's request-size limit. */
export const imageSchema = z
  .string()
  .startsWith('data:image/jpeg;base64,')
  .max(800_000);

export const clientKey = (request: NextRequest) =>
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
