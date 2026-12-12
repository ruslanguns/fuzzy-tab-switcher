import { screens } from './Demo'

export default {
  ...screens,
  title: 'Screens/Switcher',
  parameters: {
    ...screens.parameters,
    docs: {
      description: {
        component:
          'Try “project”, the alias “docs”, arrow keys and Enter. Opening and closing are simulated. Preferences last until the story or controls change.',
      },
    },
  },
}

export const Playground = {}
export const Matches = { args: { search: 'project' } }
export const Empty = { args: { count: 0 } }
export const Single = { args: { count: 1 } }
export const Fifty = { args: { count: 50 } }
export const FiveHundred = { args: { count: 500, compact: true } }
export const Loading = { args: { state: 'loading' } }
export const Retry = { args: { state: 'loadError' } }
