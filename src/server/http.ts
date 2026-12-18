import 'server-only';
import { NextResponse } from 'next/server';
import type { ApiErrorCode } from '@/lib/types';

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  not_found: 404,
  bad_request: 400,
  rate_limited: 429,
  code_invalid: 422,
  code_expired: 410,
  upload_failed: 503,
  session_expired: 410,
  server_error: 500,
};

export class HttpError extends Error {
  constructor(public code: ApiErrorCode, message: string) {
    super(message);
  }
}

export const ok = <T>(body: T) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });

export function fail(error: unknown) {
  const httpError = error instanceof HttpError ? error : new HttpError('server_error', 'Something went wrong');
  return NextResponse.json(
    { error: { code: httpError.code, message: httpError.message } },
    { status: STATUS[httpError.code], headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Wrap a route handler so thrown HttpErrors become JSON error responses. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return fail(e);
    }
  };
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Simulated network latency so loading states are visible. */
export const latency = (min = 350, max = 900) => sleep(min + Math.random() * (max - min));
