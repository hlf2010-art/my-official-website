import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'plugin-inspect-react-code'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // Local dev has no Vercel serverless runtime — proxy chat API to production
      '/api': {
        target: 'https://hualinfeng.vercel.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
