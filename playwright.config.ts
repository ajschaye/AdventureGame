import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;
const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: ci,
  workers: 2,
  // The game slows down with the frame rate, and a CI runner draws slowly.
  timeout: 180_000,
  expect: { timeout: 15_000 },
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    // Locally this uses the Chrome that is already installed; CI uses the bundled Chromium.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...(ci ? {} : { channel: 'chrome' }) } },
    // WebKit runs only the tests marked [W].
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grep: /\[W\]/ },
  ],
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url, reuseExistingServer: !ci },
});
