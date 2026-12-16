/**
 * Key-value persistence behind one interface, so the native app can swap localStorage
 * for Capacitor Preferences (or a server sync) without touching the rest of the code.
 */
export interface KV { get<T>(key: string, dflt: T): T; set(key: string, value: unknown): void }

const PREFIX = 'mp.';
export const localKV: KV = {
  get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* private mode / quota */ } },
};

let kv: KV = localKV;
export const storage = { use(next: KV) { kv = next; }, get: <T>(k: string, d: T) => kv.get(k, d), set: (k: string, v: unknown) => kv.set(k, v) };
