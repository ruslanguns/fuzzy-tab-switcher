import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'

const { background } = JSON.parse(
  await readFile('dist/safari/manifest.json', 'utf8'),
)
assert.deepEqual(background, { service_worker: 'background.js' })

const data = {}
const ignored = { addListener() {} }
let activate
let command
let switched
const browser = {
  storage: {
    local: {
      get: async () => structuredClone(data),
      set: async (patch) => Object.assign(data, structuredClone(patch)),
    },
  },
  tabs: {
    onActivated: {
      addListener: (fn) => {
        activate = fn
      },
    },
    onRemoved: ignored,
    onDetached: ignored,
    get: async (id) => ({ id, windowId: 1 }),
    update: async (id, options) => {
      if (options.active) switched = id
    },
  },
  windows: {
    onFocusChanged: ignored,
    onRemoved: ignored,
    getLastFocused: async () => ({ id: 1 }),
  },
  commands: {
    onCommand: {
      addListener: (fn) => {
        command = fn
      },
    },
  },
}

// Execute the actual bundle as a classic script, without a module loader.
const source = await readFile(
  `dist/safari/${background.service_worker}`,
  'utf8',
)
runInNewContext(source, { browser })
await activate({ windowId: 1, tabId: 11 })
await activate({ windowId: 1, tabId: 22 })
await command('quick-switch')
assert.equal(switched, 11)
console.log(
  'Safari classic worker registered and switched back to the previous tab',
)

const beforePrivate = JSON.stringify(data)
browser.tabs.get = async (id) => ({ id, windowId: 2, incognito: true })
browser.windows.getLastFocused = async () => ({ id: 2, incognito: true })
await activate({ windowId: 2, tabId: 33 })
await activate({ windowId: 2, tabId: 44 })
await command('quick-switch')
assert.equal(switched, 33)
assert.equal(JSON.stringify(data), beforePrivate)
