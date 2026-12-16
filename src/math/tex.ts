/** Math rendering. KaTeX is bundled (works offline); every formula was already compiled at build time. */
import katex from 'katex';
import 'katex/dist/katex.min.css';

const cache = new Map<string, string>();
/** one TeX formula → HTML */
export function K(tex: string, display = false): string {
  const key = (display ? 'D' : 'I') + tex;
  let html = cache.get(key);
  if (html == null) {
    html = katex.renderToString(tex, { throwOnError: false, displayMode: display, strict: 'ignore' });
    cache.set(key, html);
  }
  return html;
}
/** content text with $inline$ / $$display$$ math (and author HTML like <b>) → HTML */
export const rich = (s: string) =>
  s.replace(/\$\$([^$]+)\$\$/g, (_, t) => K(t, true)).replace(/\$([^$]+)\$/g, (_, t) => K(t));
