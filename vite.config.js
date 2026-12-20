import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import {
  generateSitemapIndex,
  generateMainSitemap,
  generateImagesSitemap,
  generateRobotsTxt,
  generateLlmsTxt,
  writeStaticSitemaps,
} from './scripts/sitemapGenerator.js'
import { writePrerenderedRoutes } from './scripts/prerenderRoutes.js'

function sitemapPlugin(prodUrl, adminRoute) {
  return {
    name: 'vite-plugin-sitemap',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0]
        const handled = ['/sitemap.xml', '/sitemap-main.xml', '/sitemap-images.xml', '/robots.txt', '/llms.txt']
        if (!handled.includes(url)) {
          return next()
        }

        const protocol = req.headers['x-forwarded-proto'] || 'http'
        const host = req.headers.host || 'localhost:5173'
        const baseUrl = `${protocol}://${host}`

        if (url === '/robots.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          return res.end(generateRobotsTxt(baseUrl, adminRoute))
        }
        if (url === '/llms.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          return res.end(generateLlmsTxt(baseUrl))
        }

        res.setHeader('Content-Type', 'application/xml; charset=utf-8')
        if (url === '/sitemap-main.xml') return res.end(generateMainSitemap(baseUrl))
        if (url === '/sitemap-images.xml') return res.end(generateImagesSitemap(baseUrl))
        return res.end(generateSitemapIndex(baseUrl))
      })
    },
    buildStart() {
      writeStaticSitemaps('./public', prodUrl, adminRoute)
    },
    closeBundle() {
      writeStaticSitemaps('./dist', prodUrl, adminRoute)
      writePrerenderedRoutes('./dist', prodUrl)
    },
  }
}

/** Bridge lokal supaya seluruh endpoint /api/* bisa diuji langsung di `npm run dev` selain di Vercel. */
const LOCAL_API_ROUTES = {
  '/api/upload-r2': './api/upload-r2.js',
  '/api/public-content': './api/public-content.js',
  '/api/bumper-order': './api/bumper-order.js',
  '/api/health': './api/health.js',
  '/api/auth': './api/auth.js',
  '/api/turnstile-verify': './api/turnstile-verify.js',
  '/api/admin-ops': './api/admin-ops.js',
  '/api/client-error': './api/client-error.js',
  '/api/cron-retry-sheet-sync': './api/cron-retry-sheet-sync.js',
}

function localApiPlugin(env) {
  return {
    name: 'vite-plugin-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = req.url?.split('?')[0]
        const targetModule = LOCAL_API_ROUTES[urlPath]
        if (!targetModule) return next()

        try {
          Object.assign(process.env, env)
          const mod = await import(targetModule)
          const handler = mod[req.method]
          if (typeof handler !== 'function') {
            res.statusCode = 405
            res.setHeader('Content-Type', 'application/json')
            return res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          }

          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const body = Buffer.concat(chunks)

          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) {
            if (Array.isArray(v)) headers.set(k, v.join(', '))
            else if (typeof v === 'string') headers.set(k, v)
          }

          const webReq = new Request(`http://${req.headers.host || 'localhost:5173'}${req.url}`, {
            method: req.method,
            headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
          })

          const webRes = await handler(webReq)
          res.statusCode = webRes.status
          webRes.headers.forEach((val, key) => res.setHeader(key, val))
          const outBuf = Buffer.from(await webRes.arrayBuffer())
          res.end(outBuf)
        } catch (err) {
          console.error(`[local-api] ${urlPath} error:`, err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: `Gagal menjalankan handler lokal ${urlPath}.` }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const DEFAULT_SITE_URL = 'https://karyavisual.arahin.biz.id'
  const rawSiteUrl = String(process.env.VITE_SITE_URL || env.VITE_SITE_URL || '')
    .trim()
    .replace(/\/$/, '')
  const prodUrl =
    !rawSiteUrl || /^https?:\/\/akv\.zakariamp\.id$/i.test(rawSiteUrl)
      ? DEFAULT_SITE_URL
      : rawSiteUrl
  const adminRoute = String(process.env.VITE_ADMIN_ROUTE || env.VITE_ADMIN_ROUTE || '/admin-akv').trim()

  return {
    define: {
      'import.meta.env.VITE_SITE_URL': JSON.stringify(prodUrl),
    },
    plugins: [react(), sitemapPlugin(prodUrl, adminRoute), localApiPlugin(env)],
    server: {
      port: 5173,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-motion': ['framer-motion'],
            'vendor-scroll': ['gsap', 'lenis'],
            'vendor-supabase': ['@supabase/supabase-js'],
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  }
})
