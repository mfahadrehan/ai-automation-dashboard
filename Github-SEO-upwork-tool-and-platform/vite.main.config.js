import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      external: [
        'electron',
        'pg',
        'pg-native',
        'dotenv',
        'openai',
        'child_process',
        'path',
        'url',
        'fs',
        'os',
        'net',
        'tls',
        'crypto',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
