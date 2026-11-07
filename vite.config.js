import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this project from /project-20263-team-12/.
// Set VITE_BASE (e.g. VITE_BASE=/) when working on a custom domain or locally at the root.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/project-20263-team-12/',
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
  },
});
