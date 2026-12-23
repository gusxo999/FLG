import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 기존 앱(5173)과 겹치지 않는 포트를 쓴다. 의존 패키지는 저장소 맨 위의 node_modules 를 그대로 쓴다.
export default defineConfig({
  plugins: [react()],
  server: { port: 5190, strictPort: true },
  preview: { port: 5191, strictPort: true },
  worker: { format: 'es' },
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
