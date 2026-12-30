import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pages = ['index', 'destinations', 'santorini', 'experiences', 'journal', 'about', 'plan']

// Replaces <!--@name--> with partials/name.html so every page shares one header and footer.
const include = () => ({
  name: 'html-include',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<!--@(\w+)-->/g, (_, name) =>
        readFileSync(resolve(import.meta.dirname, `partials/${name}.html`), 'utf8')),
  },
})

export default defineConfig({
  base: './',
  plugins: [include()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])),
    },
  },
})
