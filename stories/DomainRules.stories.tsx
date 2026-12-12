import { useSignal } from '@preact/signals'
import type { Meta } from '@storybook/preact-vite'
import { DomainRules } from '../src/components/popup/DomainRules'
import { defaults } from '../src/core/preferences'

function Rules({ aliases }: { aliases: boolean }) {
  const preferences = useSignal({
    ...defaults,
    aliases: [{ name: 'd', domain: 'docs.test' }],
    excluded: ['archive.test'],
  })
  return (
    <div class='sample settings'>
      <DomainRules
        aliases={aliases}
        preferences={preferences.value}
        change={(patch) => {
          preferences.value = { ...preferences.value, ...patch }
        }}
      />
    </div>
  )
}

export default {
  title: 'Patterns/Domain rules',
  component: Rules,
  args: { aliases: true },
  parameters: {
    docs: {
      description: {
        component:
          'Add or remove domains in memory. Enter a duplicate or a URL with a path to preview validation.',
      },
    },
  },
} satisfies Meta<typeof Rules>

export const Aliases = {}
export const Exclusions = { args: { aliases: false } }
