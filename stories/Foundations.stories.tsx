import {
  ActionIcon,
  BackIcon,
  EnterIcon,
  SearchIcon,
  SettingsIcon,
} from '../src/components/popup/Icons'
import { t } from '../src/i18n'

export default {
  title: 'Foundations/Tokens',
  parameters: {
    docs: {
      description: {
        component:
          'Live specimens use the popup stylesheet. Switch the theme and language in the toolbar to review both palettes and translated labels.',
      },
    },
  },
}

const palette = [
  'background',
  'foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'selection',
  'selection-edge',
  'playing',
  'silenced',
  'match',
  'border',
  'control-border',
  'ring',
]
const icons = {
  search: SearchIcon,
  settings: SettingsIcon,
  returnSearch: BackIcon,
  pinned: () => <ActionIcon action='pinned' />,
  muted: () => <ActionIcon action='muted' />,
  audible: () => <ActionIcon action='audio' />,
  sleeping: () => <ActionIcon action='sleeping' />,
  select: EnterIcon,
} as const

export function Colors() {
  return (
    <section class='sample'>
      <h2>Semantic colors</h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(185px,1fr))',
          gap: '1rem',
        }}
      >
        {palette.map((token) => (
          <div key={token}>
            <span
              class='swatch'
              style={{ background: `hsl(var(--${token}))` }}
            />
            <code>--{token}</code>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Typography() {
  return (
    <section class='sample'>
      <h2>System sans</h2>
      {(['base', 'sm', 'xs'] as const).map((size) => (
        <div key={size} class='sample-row'>
          <code>--text-{size}</code>
          <span style={{ fontSize: `var(--text-${size})` }}>{t('search')}</span>
        </div>
      ))}
    </section>
  )
}

export function Spacing() {
  return (
    <>
      <section class='sample'>
        <h2>Spacing</h2>
        {[1, 2, 3, 4, 5, 8].map((step) => (
          <div key={step} class='sample-row'>
            <code>{step} × --spacing</code>
            <span
              style={{
                width: `calc(var(--spacing) * ${step})`,
                height: '1rem',
                background: 'hsl(var(--match))',
              }}
            />
          </div>
        ))}
      </section>
      <section class='sample'>
        <h2>Radii</h2>
        <div class='sample-row'>
          {['md', 'lg'].map((radius) => (
            <div key={radius}>
              <span
                class='swatch'
                style={{
                  borderRadius: `var(--radius-${radius})`,
                  background: 'hsl(var(--selection))',
                }}
              />
              <code>--radius-{radius}</code>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

export function Icons() {
  return (
    <section class='sample'>
      <h2>Icons</h2>
      {(Object.keys(icons) as (keyof typeof icons)[]).map((key) => {
        const Icon = icons[key]
        return (
          <div key={key} class='sample-row'>
            <Icon />
            {t(key)}
          </div>
        )
      })}
    </section>
  )
}
