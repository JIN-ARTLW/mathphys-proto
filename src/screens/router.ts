/** One screen at a time. Each screen owns the main area and the main button while it is active. */
export interface Screen {
  /** main (footer) button */
  primary(): void;
  /** keyboard, when no bridge is open */
  key?(e: KeyboardEvent): void;
  leave?(): void;
}
let current: Screen | null = null;
export const router = {
  go(s: Screen) { current?.leave?.(); current = s; },
  get current() { return current; },
};
