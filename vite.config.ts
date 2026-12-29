import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { execSync } from "child_process";
import { componentTagger } from "lovable-tagger";
import { splitVendorChunkPlugin } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { VitePWA } from 'vite-plugin-pwa';

// Build stamp shown at the end of the app so you can tell which version you are running.
function gitSha(): string {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { return (process.env.GITHUB_SHA || 'dev').slice(0, 7); }
}
const APP_VERSION = JSON.stringify(process.env.npm_package_version || '1.0.0');
const APP_BUILD = JSON.stringify({ sha: gitSha(), date: new Date().toISOString().slice(0, 10) });

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: { __APP_VERSION__: APP_VERSION, __APP_BUILD__: APP_BUILD },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    // Split vendor chunks for better caching
    splitVendorChunkPlugin(),
    // Component tagging for development
    mode === 'development' ? componentTagger() : null,
    // Bundle analyzer in build mode with stats flag
    (mode === 'production' && process.env.STATS) ? visualizer({
      filename: 'dist/stats.html',
      open: true,
      gzipSize: true,
    }) : null,
    // PWA Plugin
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // registration is deferred to idle in src/utils/pwaUtils.ts
      includeAssets: ['favicon.ico', 'logo.png', 'apple-touch-icon-180x180.png', 'maskable-icon-512x512.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Để Tui Trả',
        short_name: 'Để Tui Trả',
        description: 'Điểm chạm của nền kinh tế số',
        theme_color: '#ffffff', // Changed to white for better splash screen appearance
        background_color: '#ffffff', // White background for splash screen
        display: 'standalone',
        start_url: '/',
        scope: '/',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        sourcemap: true,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/__/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module',
        navigateFallback: 'index.html'
      }
    }),
  ].filter((plugin): plugin is NonNullable<typeof plugin> => plugin !== null),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimize build performance
    target: 'es2015',
    cssCodeSplit: true,
    reportCompressedSize: false, // Faster builds
    // Chunk optimization
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Let Vite handle other chunks automatically
          return null;
        },
      },
    },
    // Transpile dependencies that need it
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    },
    // Make builds faster with reasonable chunk sizes
    chunkSizeWarningLimit: 1000,
  },
  // Optimize dev performance
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'firebase/app', 'firebase/auth', 'firebase/firestore'],
    exclude: [], // Add any problematic packages here
  },
}));
