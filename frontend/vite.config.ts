/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/testing/setup.ts',
    pool: 'vmThreads',
    maxWorkers: 6,
    vmMemoryLimit: '1GB',
    testTimeout: 10_000,
  },
  server: {
    proxy: {
      '/_allauth': { target: 'http://127.0.0.1:8000' },
      '/accounts': { target: 'http://127.0.0.1:8000' }, // vuelta de Google
      '/api': { target: 'http://127.0.0.1:8000' },
    }
  }
})
