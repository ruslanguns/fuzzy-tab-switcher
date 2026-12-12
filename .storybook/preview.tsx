import type { Preview } from '@storybook/preact-vite'
import type { ComponentChildren } from 'preact'
import { useLayoutEffect } from 'preact/hooks'
import { applyAppearance } from '../src/appearance'
import type { Preferences } from '../src/core/preferences'
import '../src/styles/main.css'
import './preview.css'

function Frame({
  theme,
  language,
  children,
}: Pick<Preferences, 'theme' | 'language'> & { children: ComponentChildren }) {
  useLayoutEffect(() => applyAppearance({ theme, language }), [theme, language])
  return <div class='specimen'>{children}</div>
}

export default {
  tags: ['autodocs'],
  initialGlobals: { theme: 'light', language: 'en' },
  globalTypes: {
    theme: {
      description: 'Popup theme',
      toolbar: {
        icon: 'paintbrush',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
          { value: 'system', title: 'System' },
        ],
      },
    },
    language: {
      description: 'Popup language',
      toolbar: {
        icon: 'globe',
        dynamicTitle: true,
        items: [
          { value: 'en', title: 'English' },
          { value: 'es', title: 'Español' },
        ],
      },
    },
  },
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    a11y: { test: 'error' },
    // Each popup owns its document language, focus, keyboard shortcuts and element IDs.
    docs: { story: { inline: false, height: '670px' } },
  },
  decorators: [
    (Story, { globals, parameters }) => (
      <div class='workbench'>
        {parameters.screen ? (
          <Story />
        ) : (
          <Frame theme={globals.theme} language={globals.language}>
            <Story />
          </Frame>
        )}
      </div>
    ),
  ],
} satisfies Preview
