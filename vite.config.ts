import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './src/manifest'
import { resolve } from 'path'
import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join } from 'path'

// Plugin para corregir rutas en HTML de extensiones
function fixExtensionHtmlPaths() {
  return {
    name: 'fix-extension-html-paths',
    writeBundle() {
      const distDir = resolve(__dirname, 'dist')
      const htmlFiles = readdirSync(distDir).filter(file => file.endsWith('.html'))
      htmlFiles.forEach(file => {
        const filePath = join(distDir, file)
        let content = readFileSync(filePath, 'utf-8')
        // Reemplazar rutas absolutas por relativas
        content = content.replace(/src="\/assets\//g, 'src="assets/')
        content = content.replace(/href="\/assets\//g, 'href="assets/')
        writeFileSync(filePath, content)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
    fixExtensionHtmlPaths(),
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        connect: resolve(__dirname, 'connect.html'),
        transaction: resolve(__dirname, 'transaction.html'),
        signMessage: resolve(__dirname, 'sign-message.html'),
      },
    },
  },
})
