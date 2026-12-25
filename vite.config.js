import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import chat from './api/chat.js';
import config from './api/config.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-api',
      configureServer(server) {
        server.middlewares.use('/api/chat', (req, res) => chat(req, res));
        server.middlewares.use('/api/config', (req, res) => config(req, res));
      },
      configurePreviewServer(server) {
        server.middlewares.use('/api/chat', (req, res) => chat(req, res));
        server.middlewares.use('/api/config', (req, res) => config(req, res));
      }
    }
  ]
});
