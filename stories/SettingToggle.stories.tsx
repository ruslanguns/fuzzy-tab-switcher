import type { Meta } from '@storybook/preact-vite'
import { useArgs } from 'storybook/preview-api'
import { SettingToggle } from '../src/components/popup/SettingToggle'
import { t } from '../src/i18n'

export default {
  title: 'Components/Setting toggle',
  component: SettingToggle,
  args: { checked: true },
  parameters: {
    docs: {
      description: {
        component:
          'The entire label is clickable. Tab to the checkbox and press Space to toggle it.',
      },
    },
  },
  render: ({ checked }) => {
    const [, updateArgs] = useArgs()
    return (
      <div class='sample settings'>
        <SettingToggle
          name='showIcons'
          checked={checked}
          label={t('showIcons')}
          onChange={(value) => updateArgs({ checked: value })}
        />
      </div>
    )
  },
} satisfies Meta<typeof SettingToggle>

export const Enabled = {}
export const Unchecked = { args: { checked: false } }
