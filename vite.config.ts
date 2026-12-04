import { defineConfig } from 'vite';
import { pwa } from './build/pwa-plugin';

// Base path: BASE_PATH env or `vite build --base=/play/snipshade/`. Defaults to "/".
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [pwa('snipshade')],
  server: { host: '127.0.0.1', port: 5431, strictPort: true },
  preview: { host: '127.0.0.1', port: 5432, strictPort: true },
});
