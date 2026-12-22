// Draws public/icon-180.png, the iPad home screen icon, from public/icon.svg. Run it with: node scripts/make-icon.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
await page.setContent(`<style>body{margin:0}svg{display:block}</style>${readFileSync('public/icon.svg', 'utf8')}`);
await page.screenshot({ path: 'public/icon-180.png' });
await browser.close();
