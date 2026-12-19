import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on all interfaces so the container port can be reached from the host.
    host: '0.0.0.0',
    port: Number(process.env.DEV_SERVER_PORT || 5173),
    proxy: {
      // process.env.API_PROXY_TARGET set to api service in compose; otherwise fallback to local development server.
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: true,
      },
      '/hubs': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: true,
        ws: true, // Forward SignalR WebSocket connections to the API as well.
      },
    },
  },
});
