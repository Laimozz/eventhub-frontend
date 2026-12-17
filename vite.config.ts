import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// restarted to clear module cache
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // AI service (eventhub-ai, cổng 8000) chạy như 1 server riêng. Đặt TRƯỚC '/api':
      // đường dẫn có tiền tố /api nên trình duyệt gửi kèm cookie access_token (path /api),
      // proxy bỏ tiền tố /api/ai-service trước khi chuyển sang AI service
      '/api/ai-service': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ai-service/, ''),
      },
      // Backend chạy cổng 8081 (8080 đang bị Docker khác chiếm). Đổi bằng biến BACKEND_URL
      '/api': { target: process.env.BACKEND_URL ?? 'http://localhost:8080', changeOrigin: true },
      '/ai': { target: 'http://localhost:8000', changeOrigin: true },
    },
  },
})
