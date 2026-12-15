import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// One runner for the three packages; each app's own vite.config.ts is only for dev and build.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['*/src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
