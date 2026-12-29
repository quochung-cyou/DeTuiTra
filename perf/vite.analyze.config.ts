// Analysis-only build: one chunk per npm package so sizes can be attributed. Not used for shipping.
import { defineConfig, mergeConfig } from 'vite';
import base from '../vite.config';
export default defineConfig(async (env) => {
  const b = typeof base === 'function' ? await (base as any)(env) : base;
  return mergeConfig(b, { build: { outDir: 'perf/dist-analyze', emptyOutDir: true, rollupOptions: { output: { manualChunks: (id: string) => {
    const m = id.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/); return m ? 'pkg-' + m[1].replace('@', '').replace('/', '-') : undefined; } } } } });
});
