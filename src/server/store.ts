import 'server-only';

/**
 * Tiny key/value store with TTL.
 * - Without env vars it keeps data in process memory (local dev).
 * - With UPSTASH_REDIS_REST_URL/TOKEN (or Vercel's KV_REST_API_URL/TOKEN) it uses Upstash Redis over REST, so all
 *   serverless instances on Vercel see the same sessions.
 * Nothing is kept longer than the TTL: the product rule is "delete everything".
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  incr(key: string, ttlSeconds: number): Promise<number>;
}

class MemoryKV implements KV {
  private data = new Map<string, { value: string; expires: number }>();

  private live(key: string) {
    const hit = this.data.get(key);
    if (!hit) return null;
    if (hit.expires < Date.now()) {
      this.data.delete(key);
      return null;
    }
    return hit;
  }
  async get<T>(key: string) {
    const hit = this.live(key);
    return hit ? (JSON.parse(hit.value) as T) : null;
  }
  async set(key: string, value: unknown, ttl: number) {
    this.data.set(key, { value: JSON.stringify(value), expires: Date.now() + ttl * 1000 });
  }
  async del(key: string) {
    this.data.delete(key);
  }
  async incr(key: string, ttl: number) {
    const hit = this.live(key);
    const next = (hit ? Number(JSON.parse(hit.value)) : 0) + 1;
    this.data.set(key, { value: JSON.stringify(next), expires: hit ? hit.expires : Date.now() + ttl * 1000 });
    return next;
  }
}

class UpstashKV implements KV {
  constructor(private url: string, private token: string) {}

  private async run<T>(command: (string | number)[]): Promise<T> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Upstash ${response.status}`);
    return ((await response.json()) as { result: T }).result;
  }
  async get<T>(key: string) {
    const raw = await this.run<string | null>(['GET', key]);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  async set(key: string, value: unknown, ttl: number) {
    await this.run(['SET', key, JSON.stringify(value), 'EX', ttl]);
  }
  async del(key: string) {
    await this.run(['DEL', key]);
  }
  async incr(key: string, ttl: number) {
    const count = await this.run<number>(['INCR', key]);
    if (count === 1) await this.run(['EXPIRE', key, ttl]);
    return count;
  }
}

const g = globalThis as unknown as { __kycStore?: KV };

export function getStore(): KV {
  if (!g.__kycStore) {
    const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
    g.__kycStore = url && token ? new UpstashKV(url, token) : new MemoryKV();
  }
  return g.__kycStore;
}
