import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import ttsHandler from './api/tts.ts';
import translateHandler from './api/translate.ts';
import youtubeHandler from './api/youtube.ts';
import aiImageHandler from './api/ai-image.ts';
import aiVideoHandler from './api/ai-video.ts';
import aiStockVideoHandler from './api/ai-stock-video.ts';
import geminiScriptHandler from './api/gemini-script.ts';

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
      server.middlewares.use('/api/ai-image', (req, res) => {
        void aiImageHandler(req, res);
      });
      server.middlewares.use('/api/ai-video', (req, res) => {
        void aiVideoHandler(req, res);
      });
      server.middlewares.use('/api/ai-stock-video', (req, res) => {
        void aiStockVideoHandler(req, res);
      });
      server.middlewares.use('/api/gemini-script', (req, res) => {
        void geminiScriptHandler(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), dakkenApiDevPlugin()],
});
