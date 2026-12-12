import type { Meta } from '@storybook/preact-vite'
import { Shortcut } from '../src/components/popup/CommandHelp'
import { parseShortcut } from '../src/core/shortcuts'
import { t } from '../src/i18n'

export default {
  title: 'Components/Shortcut',
  args: { binding: 'Alt+K', mac: false, available: true },
  parameters: {
    docs: {
      description: {
        component:
          'An empty browser binding is unassigned. A browser that omits the command cannot tell us the shortcut.',
      },
    },
  },
  render: ({ binding, mac, available }) => (
    <div class='sample'>
      <Shortcut
        shortcut={available ? parseShortcut(binding, mac) : undefined}
        label={t('openClose')}
      />
    </div>
  ),
} satisfies Meta<{ binding: string; mac: boolean; available: boolean }>

export const WindowsAndLinux = {}
export const Mac = { args: { binding: 'Command+Shift+K', mac: true } }
export const Unassigned = { args: { binding: '' } }
export const Unavailable = { args: { available: false } }
