import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import ttsHandler from './api/tts.ts';
import translateHandler from './api/translate.ts';
import youtubeHandler from './api/youtube.ts';

function dakkenApiDevPlugin(): Plugin {
  return {
    name: 'dakken-api-dev-middleware',
    configureServer(server) {
      server.middlewares.use('/api/tts', (req, res) => {
        void ttsHandler(req, res);
      });
      server.middlewares.use('/api/translate', (req, res) => {
        void translateHandler(req, res);
      });
      server.middlewares.use('/api/youtube', (req, res) => {
        void youtubeHandler(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), dakkenApiDevPlugin()],
});
