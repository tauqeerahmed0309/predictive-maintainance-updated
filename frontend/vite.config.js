import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  preview: {
    host: '0.0.0.0',
    allowedHosts: [
      '.onrender.com',
      'predictive-maintenance-ui-sw9t.onrender.com',
      'localhost',
      '127.0.0.1',
    ],
  },
})
