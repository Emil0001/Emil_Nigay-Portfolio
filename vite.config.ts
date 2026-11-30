import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { GET } from './api/locale';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-country-fallback',
      configureServer(server) {
        server.middlewares.use('/api/locale', (_request, response) => {
          const result = GET(new Request('http://localhost/api/locale'));
          response.statusCode = result.status;
          result.headers.forEach((value, key) => response.setHeader(key, value));
          void result.text().then((body) => response.end(body));
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'] },
      },
    },
  },
});
