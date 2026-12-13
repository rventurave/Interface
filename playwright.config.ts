import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', timeout: 60000, fullyParallel: false,
  use: {
    baseURL: 'http://localhost:5173/Interface/',
    viewport: { width: 1440, height: 1000 },
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  webServer: { command: 'npm run dev -- --host 127.0.0.1', url: 'http://localhost:5173/Interface/', reuseExistingServer: !process.env.CI },
});
