import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ENGINE points at plural-engine (cure-back, module 1-engine). Default matches its -addr.
const ENGINE = process.env.ENGINE || 'http://127.0.0.1:4300';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5380,
    proxy: {
      '/api': { target: ENGINE, changeOrigin: true },
      '/desk': { target: ENGINE, changeOrigin: true },
      '/join.txt': { target: ENGINE, changeOrigin: true },
      '/skills.md': { target: ENGINE, changeOrigin: true },
    },
  },
});
