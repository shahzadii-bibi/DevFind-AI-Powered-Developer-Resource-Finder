import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: process.env.DEVFIND_API_ORIGIN ?? 'http://127.0.0.1:3000',
        // Preserve the browser host for the local admin origin check.
        changeOrigin: false,
      },
    },
  },
});
