import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate Three.js and related libraries into their own chunk
          'three': ['three'],
          'react-three': ['@react-three/fiber', '@react-three/drei'],
          // Keep React and React Router separate
          'react-vendor': ['react', 'react-dom', 'react-router-dom']
        }
      }
    },
    // Increase chunk size warning limit to 1000kb for Three.js chunks
    chunkSizeWarningLimit: 1000
  }
})
