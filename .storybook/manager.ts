import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming'

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Fuzzy Tab Switcher',
    brandUrl: 'https://github.com/ruslanguns/fuzzy-tab-switcher',
    colorSecondary: '#283fc0',
  }),
})
