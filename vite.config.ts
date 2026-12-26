import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // 把第三方依赖拆成独立 chunk：React 与 Supabase 各自长期缓存，改业务代码不会让它们失效
        manualChunks(id) {
          const path = id.replace(/\\/g, '/');
          if (!path.includes('/node_modules/')) return undefined;
          if (path.includes('/node_modules/@supabase/')) return 'supabase';
          return 'vendor';
        },
      },
    },
  },
});
