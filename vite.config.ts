import { defineConfig } from 'vite'

// Minimal declaration: @types/node is intentionally not a dependency.
declare const process: { env: Record<string, string | undefined> }

// GitHub Pages project sites are served from /<repo>/, so CI sets BASE_PATH.
// Local builds stay relative and portable to any static host.
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  server: { host: true },
})
