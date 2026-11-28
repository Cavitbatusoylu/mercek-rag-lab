import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base so the build works from any sub-path (e.g. GitHub Pages
// project sites at /mercek-rag-lab/). Routing is hash-based, so no
// server-side rewrites are needed.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Vitest stubs CSS imports as empty strings by default. The token file
    // is read (as ?raw) by the contrast tests, so let it through.
    css: { include: [/src\/styles\/tokens\.css/] },
  },
});
