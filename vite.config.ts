import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build can be served from any folder. Vercel sets BASE_PATH, because an address without
  // its last slash needs full paths.
  base: process.env.BASE_PATH || './',
  plugins: [react()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
