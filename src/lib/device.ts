/** Phones and tablets with a touch camera skip the "pick a device" step. */
export function detectDevice(): 'desktop' | 'phone' {
  if (typeof window === 'undefined') return 'desktop';
  const touch = window.matchMedia('(pointer: coarse)').matches;
  return touch ? 'phone' : 'desktop';
}

/** Failure scenarios for reviewers: ?demo=blurry,expired,uploadfail,nomatch,reject,slow */
export function demoFlagsFromUrl(): string[] {
  if (typeof window === 'undefined') return [];
  const raw = new URLSearchParams(window.location.search).get('demo');
  return raw ? raw.split(',').map((flag) => flag.trim()).filter(Boolean) : [];
}
