import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // The browser only talks to one origin, so cookies work without CORS.
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:3000' },
  },
  test: { environment: 'jsdom' },
});
