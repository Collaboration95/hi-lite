import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { llmPlugin } from './server/llmPlugin.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), llmPlugin(env.OPENAI_API_KEY ?? '', env.OPENAI_MODEL ?? '')],
    server: { port: 5181, strictPort: true },
    preview: { port: 5181, strictPort: true },
  };
});
