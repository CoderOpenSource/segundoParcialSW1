import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // 👇 Redirige automáticamente WebSocket hacia backend en puerto 3000
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true, // 👈 Habilita WebSocket
        changeOrigin: true,
      },
    },
  },
});
