import { resolve } from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')
  const backendTarget = (env.VITE_API_TARGET_URL || 'http://localhost/momora-AI').replace(/\/+$/, '')

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': resolve(import.meta.dirname, 'src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('react-router-dom') ||
                id.includes('react-router') ||
                id.includes('\\react\\') ||
                id.includes('/react/') ||
                id.includes('\\react-dom\\') ||
                id.includes('/react-dom/')
              ) {
                return 'vendor-react'
              }
              if (id.includes('lucide-react')) return 'vendor-icons'
              if (id.includes('axios')) return 'vendor-http'
            }
            return undefined
          },
        },
      },
    },
    server: {
      port: 5173,
      open: false,
      proxy: {
        '/momora-api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/momora-api/, ''),
        },
      },
    },
  }
})
