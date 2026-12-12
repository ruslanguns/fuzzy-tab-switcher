import { build } from 'vite'

await build()

// Safari's packager flags background.type. Give it a classic worker with
// no module imports, using the browser API provided by Safari itself.
await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: 'dist/safari',
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/background.js',
      external: ['webextension-polyfill'],
      output: {
        format: 'iife',
        entryFileNames: 'background.js',
        globals: { 'webextension-polyfill': 'browser' },
      },
    },
  },
})
