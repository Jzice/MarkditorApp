/// <reference types="vite/client" />
/// <reference types="./src/vite-env.d.ts" />

import path from 'node:path'
import fs from 'node:fs'
import { UserConfig, defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json'

const vditorDir = path.resolve(__dirname, 'node_modules/vditor')
const vditorDistDir = vditorDir
const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.json': 'application/json', '.html': 'text/html',
}

function copyDirSync(src: string, dest: string) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    entry.isDirectory() ? copyDirSync(s, d) : fs.copyFileSync(s, d)
  }
}

/**
 * Serves Vditor's static assets at /lib path (matching cdn: "./lib" in Editor.tsx).
 * Dev: serves from node_modules via middleware. Build: copies dist/ to output.
 */
function vditorAssetsPlugin(): Plugin {
  return {
    name: 'vditor-assets',
    configureServer(server) {
      server.middlewares.use('/lib', (req, res, next) => {
        const url = req.url || '/'
        const filePath = path.join(vditorDistDir, url)
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath)
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
          res.end(fs.readFileSync(filePath))
        } else {
          next()
        }
      })
    },
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist/lib')
      copyDirSync(vditorDistDir, outDir)
      console.log('[vditor-assets] Copied vditor dist to dist/lib/')
    },
  }
}

// https://vitejs.dev/config/
/** @type {import('vite').UserConfig} */
// @ts-ignor
export default defineConfig(async ({ command }): Promise<UserConfig> => {
  const isServe = command === 'serve'
  const isBuild = command === 'build'
  const sourcemap = isServe || !!process.env.VSCODE_DEBUG

  return {
    resolve: {
      alias: {
        '@': path.join(__dirname, 'src'),
        '@shared': path.join(__dirname, 'shared')
      },
    },
    plugins: [react(), vditorAssetsPlugin()],
    // prevent vite from obscuring rust errors
    clearScreen: false,
    // Tauri expects a fixed port, fail if that port is not available
    // server: {
    //   strictPort: true,
    // },
    // to access the Tauri environment variables set by the CLI with information about the current target
    envPrefix: ['VITE_', 'TAURI_PLATFORM', 'TAURI_ARCH', 'TAURI_FAMILY', 'TAURI_PLATFORM_VERSION', 'TAURI_PLATFORM_TYPE', 'TAURI_DEBUG'],
    build: {
      // Tauri uses Chromium on Windows and WebKit on macOS and Linux
      target: process.env.TAURI_PLATFORM == 'windows' ? 'chrome105' : 'safari13',
      // don't minify for debug builds
      minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
      // 为调试构建生成源代码映射 (sourcemap)
      sourcemap: !!process.env.TAURI_DEBUG,
    },

    server: process.env.VSCODE_DEBUG ? (() => {
      const url = new URL(pkg.debug.env.VITE_DEV_SERVER_URL)
      return {
        host: url.hostname,
        port: +url.port,
      }
    })() : undefined,
  }
})
