import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// In dev, the home-server Express app handles the API (default port 8080).
const API_TARGET = process.env.API_TARGET ?? 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'build'
  },
  server: {
    port: 3000,
    proxy: {
      // '/elf' also covers '/elfList'
      '/elf': API_TARGET
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js']
  }
})
