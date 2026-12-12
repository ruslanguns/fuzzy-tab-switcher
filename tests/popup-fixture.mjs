import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

// The same WebDriver interactions run against each shipped popup. Only the
// loopback test origin supplies extension APIs outside the browser toolbar.
function installFixture(messages, commands, safari) {
  const events = { addListener() {}, removeListener() {} }
  const tabs = [
    {
      id: 1,
      windowId: 1,
      title: 'Fuzzy Tab Switcher',
      url: 'https://docs.test/',
    },
  ]
  window.browser = window.chrome = {
    runtime: {
      id: 'fixture',
      getURL: () =>
        safari ? 'safari-web-extension://fixture/' : 'moz-extension://fixture/',
      getPlatformInfo: async () => ({ os: safari ? 'mac' : 'linux' }),
    },
    i18n: {
      getMessage: (key, value) =>
        messages[key].message.replace(/\$\w+\$/g, () => value ?? ''),
    },
    commands: {
      update: safari
        ? undefined
        : async ({ name, shortcut }) => {
            commands[name].suggested_key.default = shortcut
          },
      getAll: async () =>
        Object.entries(commands).map(([name, command]) => ({
          name,
          shortcut: command.suggested_key[safari ? 'mac' : 'default'],
        })),
    },
    storage: {
      local: {
        get: async () => JSON.parse(localStorage.getItem('prefs') ?? '{}'),
        set: async (data) =>
          localStorage.setItem('prefs', JSON.stringify(data)),
      },
    },
    windows: { getCurrent: async () => ({ id: 1 }) },
    tabs: {
      query: async () => tabs,
      onCreated: events,
      onUpdated: events,
      onRemoved: events,
      onMoved: events,
      onAttached: events,
    },
  }
}

export async function servePopup(target) {
  const read = (path) => readFile(`dist/${target}/${path}`, 'utf8')
  const { commands } = JSON.parse(await read('manifest.json'))
  const messages = await read('_locales/en/messages.json')
  const fixture = `<script>(${installFixture})(${messages},${JSON.stringify(commands)},${target === 'safari'})</script>`
  const html = (await read('src/popup.html')).replace(
    '<head>',
    `<head>${fixture}`,
  )
  const files = new Map([
    ['/src/popup.html', ['text/html', html]],
    ['/popup.js', ['text/javascript', await read('popup.js')]],
    ['/popup.css', ['text/css', await read('popup.css')]],
  ])
  if (html.includes('../history.js')) {
    files.set('/history.js', ['text/javascript', await read('history.js')])
  }
  const server = createServer((req, res) => {
    const file = files.get(req.url)
    if (!file) return res.writeHead(404).end()
    res
      .writeHead(200, { 'Content-Type': `${file[0]}; charset=utf-8` })
      .end(file[1])
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: `http://127.0.0.1:${server.address().port}/src/popup.html`,
    close: () => server.close(),
  }
}
