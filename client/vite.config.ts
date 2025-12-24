import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
   plugins: [react()],
   server: {
      host: true,
      port: 5173,
      proxy: {
         // Any requests to /api/... will be redirected to the external server to avoid CORS problems. !! ONLY IN DEVELOPMENT.
         '/api': {
            target: 'http://127.0.0.1:10000', changeOrigin: true,
            secure: false,
            rewrite: path => path.replace(/^\/api/, '') // remove /api prefix
         }
      }
   }
});
