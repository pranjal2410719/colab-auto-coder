import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: { popup: resolve(__dirname, 'index.html'), background: resolve(__dirname, 'src/background/index.ts'), content: resolve(__dirname, 'src/content/index.ts') },
      output: { entryFileNames: (chunk) => chunk.name === 'background' ? 'background.js' : chunk.name === 'content' ? 'content.js' : 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' }
    }
  }
});
