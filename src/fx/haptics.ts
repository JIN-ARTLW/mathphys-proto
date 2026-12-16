/**
 * Vibration behind an adapter. Web: navigator.vibrate (Android only; iOS Safari has none).
 * The native wrapper should call haptics.use(...) with Capacitor Haptics.
 */
type Pattern = number | number[];
let impl = (p: Pattern) => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };
export const haptics = { use(fn: (p: Pattern) => void) { impl = fn; } };
export const buzz = (p: Pattern) => impl(p);
