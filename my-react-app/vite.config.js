// vite.config.ts 或 vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 流式接口（text/plain）
      '/flux-stream': {
        target: 'http://localhost:9003',
        changeOrigin: true,
        ws: false, // 纯 HTTP 流
      },
      // 会话管理：新建 / 重命名 / 删除 / 列表 / 历史
      '/session': {
        target: 'http://localhost:9003',
        changeOrigin: true,
      },
      '/sessions': {
        target: 'http://localhost:9003',
        changeOrigin: true,
      },
      '/history': {
        target: 'http://localhost:9003',
        changeOrigin: true,
      },
       '/title': {
        target: 'http://localhost:9003',
        changeOrigin: true,
      }
    },
  },
})
