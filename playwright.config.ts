import { defineConfig, devices } from '@playwright/test'

// The anonymous CI suite uses only synthetic network responses. Explicitly
// opt in; authenticated release checks must use a dedicated test backend.
const mockBackend = process.env.E2E_MOCK_BACKEND === '1'
if (mockBackend && (process.env.E2E_TEST_EMAIL || process.env.E2E_TEST_PASSWORD)) {
  throw new Error('Mocked E2E cannot be combined with authenticated test credentials')
}

const useSystemChrome = process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === '1'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    headless: true,
    ...(mockBackend ? { serviceWorkers: 'block' as const } : {}),
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI && !mockBackend,
    ...(mockBackend
      ? { env: {
          VITE_SUPABASE_URL: 'https://savora-e2e.invalid',
          VITE_SUPABASE_ANON_KEY: 'e2e-non-secret-placeholder',
          VITE_SENTRY_DSN: '',
        } }
      : {}),
    timeout: 180_000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(useSystemChrome ? { channel: 'chrome' as const } : {}),
        launchOptions: {
          args: ['--disable-dev-shm-usage'],
        },
      },
    },
  ],
})
