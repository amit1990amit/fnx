/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // Local development only: same-origin /api like the Nginx proxy in Docker.
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    sourcemap: false,
  },
  css: {
    modules: { localsConvention: 'camelCaseOnly' },
  },
  test: {
    environment: 'jsdom',
    // env.js runs first, exactly as index.html loads it before the bundle.
    setupFiles: ['./public/environment/env.js', './src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
