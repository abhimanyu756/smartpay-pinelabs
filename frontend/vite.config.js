import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Custom SPA fallback — rewrite non-file URLs to /index.html so React Router handles them
function spaFallback() {
  return {
    name: 'spa-fallback',
    configureServer(server) {
      // Must run BEFORE Vite's built-in middleware
      server.middlewares.use((req, res, next) => {
        const url = req.url || ''
        const pathname = url.split('?')[0]

        // Only rewrite if it's NOT an API/asset/Vite-internal request
        if (
          !pathname.startsWith('/api') &&
          !pathname.startsWith('/@') &&
          !pathname.startsWith('/node_modules') &&
          !pathname.startsWith('/src') &&
          !pathname.includes('.')
        ) {
          // Preserve query string
          const queryString = url.includes('?') ? url.substring(url.indexOf('?')) : ''
          req.url = '/index.html' + queryString
        }
        next()
      })
    }
  }
}

export default defineConfig({
  plugins: [spaFallback(), react(), tailwindcss()],
  appType: 'spa',
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
})
