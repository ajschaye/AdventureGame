import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build can be served from any folder.
  base: './',
  plugins: [react()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
