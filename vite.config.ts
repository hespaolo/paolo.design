import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic'
    })
  ],
  build: {
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Core React libraries
          if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
            return 'react-vendor'
          }
          // Three.js and related libraries
          if (id.includes('three') || id.includes('@react-three')) {
            return 'three-vendor'
          }
          // Page components
          if (id.includes('/pages/')) {
            return 'pages'
          }
          // UI components
          if (id.includes('/components/')) {
            return 'components'
          }
          // Utils and hooks
          if (id.includes('/utils/') || id.includes('/hooks/')) {
            return 'utils'
          }
          // Default chunk for everything else
          return 'vendor'
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      },
      treeshake: {
        moduleSideEffects: false
      }
    },
    chunkSizeWarningLimit: 500,
    sourcemap: false,
    cssCodeSplit: true,
    target: 'esnext',
    reportCompressedSize: false
  },
  optimizeDeps: {
    include: [
      'react', 
      'react-dom', 
      'react-router-dom'
    ],
    exclude: [
      'three',
      '@react-three/fiber',
      '@react-three/drei'
    ]
  },
  server: {
    hmr: {
      overlay: false
    }
  },
  esbuild: {
    drop: ['console', 'debugger'],
    // Enable tree shaking
    treeShaking: true
  }
})
