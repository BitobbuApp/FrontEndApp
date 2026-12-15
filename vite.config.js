import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const APP_VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || Date.now().toString()

function versionManifestPlugin(version) {
  return {
    name: 'bitobbu-version-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version }),
      })
    },
  }
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    react(),
    versionManifestPlugin(APP_VERSION),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      injectManifest: {
        injectionPoint: undefined,
      },
      includeAssets: ['vite.svg'],
      manifest: {
        name: 'Bitobbu PWA',
        short_name: 'Bitobbu',
        description: 'La App B2B Definitiva',
        theme_color: '#D2FC31',
        background_color: '#1E293B',
        display: 'standalone',
        icons: [
          {
            src: 'vite.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: 'vite.svg',
            sizes: '512x512',
            type: 'image/svg+xml'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Serve index.html for all routes in dev — fixes F5 refresh 404s
    historyApiFallback: true,
  },
})
