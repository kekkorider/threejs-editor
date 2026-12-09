import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { editorProjectPlugin } from './scripts/editorProjectPlugin.ts'

export default defineConfig({
  plugins: [vue(), editorProjectPlugin()],
  optimizeDeps: {
    // Recast ships WASM; Vite prebundling breaks init in the browser.
    exclude: [
      'recast-navigation',
      '@recast-navigation/core',
      '@recast-navigation/generators',
      '@recast-navigation/wasm',
    ],
  },
  build: {
    outDir: 'build',
  },
})
