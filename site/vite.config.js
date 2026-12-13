import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// base './' + singlefile：dist/index.html 单文件，可直接双击打开（file://）
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    chunkSizeWarningLimit: 2000,
    assetsInlineLimit: 100000000
  }
})
