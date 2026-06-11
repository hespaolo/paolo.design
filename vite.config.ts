/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      // Enable JSX runtime
      jsxRuntime: 'automatic',
    }),
    ViteImageOptimizer({
      jpg: {
        quality: 80,
      },
      jpeg: {
        quality: 80,
      },
      png: {
        quality: 80,
      },
      webp: {
        quality: 80,
      },
    }),
  ],
  build: {
    // Enable minification
    minify: 'esbuild',
    // Optimize chunk splitting
    rollupOptions: {
      output: {
        // Function form so shared helper modules (jsx-runtime, scheduler…)
        // can't be hoisted into the react-three chunk — that would drag
        // three.js back onto the eager critical path.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(three|three-stdlib)\//.test(id)) return 'three'
          // @react-three/* is NOT pinned: a manual chunk for it gets shared
          // helpers hoisted in and ends up statically imported by the entry.
          // Left automatic, Rollup keeps it behind the lazy route boundaries.
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) {
            return 'react-vendor'
          }
          return undefined
        },
        // Optimize chunk naming
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    },
    // 800kb covers the lazy Three.js chunk (~770kb on three@0.180) without silencing future
    // bloat in the main bundle (~340kb) or any other chunk crossing the line. three is loaded
    // via dynamic import() behind the lazy route boundaries, so it's never on the critical path.
    chunkSizeWarningLimit: 800,
    // Enable source maps for debugging
    sourcemap: false,
    // Optimize CSS
    cssCodeSplit: true,
    // Target modern browsers
    target: 'esnext'
  },
  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'three', '@react-three/fiber', '@react-three/drei'],
    exclude: []
  },
  // Server configuration
  server: {
    hmr: {
      overlay: false
    }
  },
  // Preview configuration for production builds
  preview: {
    port: 4173,
    strictPort: true
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
