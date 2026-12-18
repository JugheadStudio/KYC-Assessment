export const dynamic = 'force-dynamic';

/** Cheap endpoint the client pings to confirm the network is back. */
export function GET() {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
