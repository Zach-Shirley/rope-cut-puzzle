import { defineConfig } from 'vite';
import { pwa } from './build/pwa-plugin';

// Base path: BASE_PATH env or `vite build --base=/play/rope-cut-puzzle/`. Defaults to "/".
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [pwa('rope-cut-puzzle')],
  server: { host: '127.0.0.1', port: 5431, strictPort: true },
  preview: { host: '127.0.0.1', port: 5432, strictPort: true },
});
