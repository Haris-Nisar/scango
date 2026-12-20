import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        admin: resolve(__dirname, 'admin.html'),
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        cashier: resolve(__dirname, 'cashier.html'),
        guard: resolve(__dirname, 'guard.html'),
        manager: resolve(__dirname, 'manager.html'),
        products: resolve(__dirname, 'products.html')
      }
    }
  }
});
