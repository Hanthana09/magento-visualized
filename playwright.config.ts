import { defineConfig, devices } from '@playwright/test';

const PORT = 5179;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  // Three viewport projects share one server; too many workers cause load timeouts.
  workers: process.env.CI ? undefined : 8,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Many parallel workers share one server; give slow first loads room.
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    // 390 px: the narrowest width a lesson must be readable at.
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } },
    // 768 px: tablet portrait, where the sidebar becomes a drawer but the scene keeps its wide layout.
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, hasTouch: true } },
  ],
  // The production build, served by `vite preview`: no on-demand compiling under load,
  // and it includes the static share pages written by scripts/share-pages.ts.
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    timeout: 180_000,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
