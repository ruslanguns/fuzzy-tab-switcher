import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'

const { background, commands } = JSON.parse(
  await readFile('dist/safari/manifest.json', 'utf8'),
)
assert.deepEqual(background, { service_worker: 'background.js' })
assert.equal(commands._execute_action.suggested_key.mac, 'Alt+Command+K')
assert.equal(commands['quick-switch'].suggested_key.mac, 'Command+Shift+K')

const data = {}
const ignored = { addListener() {} }
let activate
let command
let removed
let detached
let activeId
let activeWindow = 1
const missing = new Set()
const moved = new Set()
const closing = new Set()
const switches = []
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
    onRemoved: {
      addListener: (fn) => {
        removed = fn
      },
    },
    onDetached: {
      addListener: (fn) => {
        detached = fn
      },
    },
    get: async (id) => {
      if (missing.has(id)) throw new Error('Tab closed')
      return {
        id,
        windowId: moved.has(id) ? 3 : activeWindow,
        active: id === activeId,
        incognito: activeWindow === 2,
      }
    },
    update: async (id, options) => {
      assert.equal(options.active, true)
      if (closing.delete(id)) {
        missing.add(id)
        throw new Error('Closed during switch')
      }
      activeId = id
      switches.push(id)
    },
  },
  windows: {
    onFocusChanged: ignored,
    onRemoved: ignored,
    getLastFocused: async () => ({
      id: activeWindow,
      incognito: activeWindow === 2,
    }),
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
async function select(tabId) {
  activeId = tabId
  await activate({ windowId: activeWindow, tabId })
}
async function quickSwitch(expected) {
  const count = switches.length
  await command('quick-switch')
  assert.deepEqual(switches.slice(count), expected == null ? [] : [expected])
  if (expected != null) await select(expected)
}

await select(11)
await quickSwitch(null)
await select(22)
await select(33)
await removed(22, { windowId: 1 })
await quickSwitch(11)
await quickSwitch(33)

// A replacement can become active before its event reaches the worker.
activeId = 11
await removed(33, { windowId: 1 })
await quickSwitch(null)
await select(44)
await select(55)
await select(66)
activeId = 44
await removed(66, { windowId: 1 })
await quickSwitch(55)
await detached(44, { oldWindowId: 1 })
await quickSwitch(11)

// Ignore moved or stale IDs and a close during update, even after restart.
for (const tab of [67, 68, 69, 70]) await select(tab)
missing.add(69)
moved.add(68)
closing.add(67)
runInNewContext(source, { browser })
await quickSwitch(11)
assert.deepEqual(data.fts_tab_toggle[1], [11, 70, 55])
await quickSwitch(70)

const beforePrivate = JSON.stringify(data)
activeWindow = 2
await select(100)
await select(101)
await select(102)
await removed(101, { windowId: 2 })
await quickSwitch(100)
await quickSwitch(102)
assert.equal(JSON.stringify(data), beforePrivate)
runInNewContext(source, { browser })
await quickSwitch(null)
activeWindow = 1
activeId = 70
await quickSwitch(11)
console.log(
  'Safari classic worker passed quick switch, close, detach, restart and private window checks',
)
