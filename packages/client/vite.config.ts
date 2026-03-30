import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solidPlugin()],
  server: {
    port: 5000,
    host: '0.0.0.0',
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
  build: {
    target: 'esnext',
  },
});
