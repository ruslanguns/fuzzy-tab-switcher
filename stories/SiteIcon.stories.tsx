import type { Meta } from '@storybook/preact-vite'
import { SiteIcon } from '../src/components/popup/TabItem'
import { favicon } from './fixtures'

export default {
  title: 'Components/Site icon',
  args: { host: 'docs.test', compact: false, icon: 'local' },
  argTypes: {
    icon: { control: 'radio', options: ['local', 'missing', 'broken'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A missing or invalid favicon falls back to the first character of the hostname. All images in this catalog are local.',
      },
    },
  },
  render: ({ host, compact, icon }) => (
    <div class='sample sample-row'>
      <SiteIcon
        host={host || 'docs.test'}
        compact={compact}
        src={
          icon === 'local'
            ? favicon
            : icon === 'broken'
              ? 'data:image/png;base64,AAAA'
              : undefined
        }
      />
      {host || 'docs.test'}
    </div>
  ),
} satisfies Meta<{ host: string; compact: boolean; icon: string }>

export const Local = {}
export const Missing = { args: { icon: 'missing', host: 'www.design.test' } }
export const Broken = { args: { icon: 'broken', compact: true } }
