import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// URL API backend. Saat dev, SELALU pakai proxy lokal ke backend localhost:4000
// agar tidak bocor ke API production meski VITE_API_URL ter-set di environment.
// VITE_API_URL tetap dipakai saat build production (Vercel).
export default defineConfig(({ command }) => {
  const apiUrl = command === 'build' ? (process.env.VITE_API_URL ?? '') : '';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: apiUrl
        ? undefined
        : {
            '/api': {
              target: 'http://localhost:4000',
              changeOrigin: true,
            },
          },
    },
  };
});
