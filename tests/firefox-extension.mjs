// Runs only in the temporary Firefox test profile, with real extension APIs.
async function waitFor(selector, text = '') {
  const end = Date.now() + 4000
  do {
    const element = document.querySelector(selector)
    if (element?.textContent.includes(text)) return element
    await new Promise((resolve) => requestAnimationFrame(resolve))
  } while (Date.now() < end)
  throw new Error(`Missing ${selector} ${text} in ${document.body.textContent}`)
}

async function edit(name, key) {
  const button = await waitFor(`button[name=${name}]`)
  button.click()
  ;(await waitFor('input[name=modifier][value="Alt+Shift"]')).click()
  const input = await waitFor('input[name=shortcutKey]')
  input.value = key
  input.dispatchEvent(new Event('input', { bubbles: true }))
  ;(await waitFor('button[type=submit]')).click()
  await waitFor('main div output', 'Atajo guardado')
}
try {
  const settings = await waitFor('footer button')
  if (!sessionStorage.getItem('changed')) {
    settings.click()
    ;(await waitFor('input[name=language][value=es]')).click()
    ;(await waitFor('nav button:nth-child(3)', 'Teclado')).click()
    await edit('quickSwitch', 'Y')
    await edit('toggle', 'J')
    sessionStorage.setItem('changed', 'yes')
    location.reload()
  } else {
    await waitFor('footer', 'Configuración')
    await waitFor('footer', 'Alt+Shift+Y')
    await waitFor('footer', 'Alt+Shift+J')
    settings.click()
    ;(await waitFor('nav button:nth-child(3)', 'Teclado')).click()
    await waitFor('main kbd', 'Alt')
    await waitFor('main', 'Y')
    await waitFor('main', 'J')
    const commands = await browser.commands.getAll()
    for (const [name, shortcut] of [
      ['_execute_action', 'Alt+Shift+J'],
      ['quick-switch', 'Alt+Shift+Y'],
    ]) {
      if (
        commands.find((command) => command.name === name)?.shortcut !== shortcut
      )
        throw new Error(`Assignment failed for ${name}`)
    }
    location.hash = 'verified'
  }
} catch (error) {
  location.hash = encodeURIComponent(error.message)
}
