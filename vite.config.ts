import { defineConfig, type Plugin } from 'vite';
import { buildContent } from './scripts/build-content.ts';

/** Recompile content/*.yaml on start and on every change; errors show in the browser overlay. */
function contentPlugin(): Plugin {
  const run = () => {
    const r = buildContent();
    r.warnings.forEach(w => console.warn(w));
    if (!r.ok) throw new Error('콘텐츠 오류\n' + r.errors.join('\n'));
    console.log('✓ ' + r.summary);
  };
  let serving = false;
  return {
    name: 'mathphys-content',
    configResolved(c) { serving = c.command === 'serve'; },
    // a build must stop on bad content; the dev server keeps running and reports it instead
    buildStart() { if (!serving) run(); else try { run(); } catch (e: any) { console.error(e.message); } },
    configureServer(server) {
      server.watcher.add('content');
      server.watcher.on('all', (_ev, file) => {
        if (!/[\\/]content[\\/].*\.ya?ml$/.test(file)) return;
        try { run(); server.ws.send({ type: 'full-reload' }); }
        catch (e: any) { console.error(e.message); server.ws.send({ type: 'error', err: { message: e.message, stack: '' } }); }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [contentPlugin()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
  server: { watch: { ignored: ['**/archive/**', '**/legacy/**'] } },
  // @ts-expect-error vitest reads this key from the same config
  test: { exclude: ['**/node_modules/**', 'archive/**'] },
});
