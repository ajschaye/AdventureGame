import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** The packages whose code or font the build contains. */
const SHIPPED = ['@fontsource-variable/fredoka', 'react', 'react-dom', 'scheduler'];

/** Puts the licences of those packages beside the game, as they ask. */
const notices: Plugin = {
  name: 'notices',
  apply: 'build',
  generateBundle() {
    const texts = SHIPPED.map((name) => `${name}\n\n${readFileSync(new URL(`node_modules/${name}/LICENSE`, import.meta.url), 'utf8').trim()}\n`);
    this.emitFile({ type: 'asset', fileName: 'third-party-licenses.txt', source: texts.join(`\n${'='.repeat(80)}\n\n`) });
  },
};

export default defineConfig({
  // Relative paths, so the build can be served from any folder. Vercel sets BASE_PATH, because an address without
  // its last slash needs full paths.
  base: process.env.BASE_PATH || './',
  plugins: [react(), notices],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
