import { expect, it } from 'vitest'
import en from '../public/_locales/en/messages.json'
import es from '../public/_locales/es/messages.json'
import manifest from '../src/manifest.json'

it('ships the same keys and substitutions for every language', () => {
  for (const messages of [en, es]) {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      const entry = messages[key]
      expect(entry.message.trim()).not.toBe('')
      const placeholders = 'placeholders' in entry ? entry.placeholders : {}
      const source = en[key]
      expect(placeholders).toEqual(
        'placeholders' in source ? source.placeholders : {},
      )
      expect(entry.message.match(/\$\w+\$/g) ?? []).toEqual(
        Object.keys(placeholders).map((name) => `$${name}$`),
      )
    }
    for (const [, key] of JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)) {
      expect(messages).toHaveProperty(key)
    }
  }
})
