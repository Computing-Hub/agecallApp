import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Same convention as the parent AgeCall app: VITE_BASE lets one build target
// either a domain root or a GitHub Pages project subpath.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3001,
  },
});
