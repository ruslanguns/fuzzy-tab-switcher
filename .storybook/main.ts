import type { StorybookConfig } from '@storybook/preact-vite'

export default {
  stories: ['../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/preact-vite',
    // The extension build has its own entry points, output and Firefox transforms.
    options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } },
  },
  storySorts: [
    {
      includeNames: true,
      order: [
        'Screens',
        ['Switcher', ['Playground', '*', 'Docs'], 'Settings'],
        'Patterns',
        'Components',
        'Foundations',
      ],
    },
  ],
  core: { disableTelemetry: true, disableProjectJson: true },
} satisfies StorybookConfig
