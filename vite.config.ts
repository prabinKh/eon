import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const djangoTarget = `http://127.0.0.1:${process.env.DJANGO_PORT || "8800"}`;

export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      sourcemap: !isProduction,
      chunkSizeWarningLimit: 1000,
      emptyOutDir: isProduction, // keep server.mjs during dev:watch rebuilds
    },
    server: {
      port: 3300,
      host: "0.0.0.0",
      allowedHosts: true,
      proxy: {
        '/api': {
          target: djangoTarget,
          changeOrigin: false,
        },
        '/django-admin': {
          target: djangoTarget,
          changeOrigin: false,
        },
        '/static/admin': {
          target: djangoTarget,
          changeOrigin: false,
        },
        '/media': {
          target: djangoTarget,
          changeOrigin: false,
        },
      },
    },
  };
});
