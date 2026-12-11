/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { jsonlensApiMiddleware } from './vite-plugin-api.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  for (const key of ['BLOB_READ_WRITE_TOKEN', 'CRON_SECRET', 'SITE_URL'] as const) {
    const value = env[key] || process.env[key];
    if (value) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'jsonlens-api',
        configureServer(server) {
          server.middlewares.use(jsonlensApiMiddleware());
        },
      },
    ],
    base: process.env.GITHUB_PAGES === 'true' ? '/jsonlens/' : '/',
  };
});
