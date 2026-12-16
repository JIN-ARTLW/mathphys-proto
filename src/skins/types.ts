/** A skin = one CSS file (tokens + decoration) + the pictures screens ask for. */
export interface CoverInfo { title: string; tag: string; en?: string; color?: string }
/** numbers shown on the home screen; `mute` is the ready-made sound button (id="mute") */
export interface HomeStats { xp: number; streak: number; lessons: number; minutes: number; mute: string }
export interface Skin {
  id: string;
  label: string;
  /** home: everything above the lesson list (cover picture, title, stats, mute button) */
  cover(unit: CoverInfo, stats: HomeStats): string;
  /** result screen: the picture above the title */
  result(win: boolean, xp: number): string;
}
