import { screens } from './Demo'

export default {
  ...screens,
  title: 'Screens/Switcher',
  parameters: {
    ...screens.parameters,
    docs: {
      description: {
        component:
          'Try “project”, arrow keys and Enter. Type “:” for filters or “>” for actions. Opening and closing are simulated. Preferences last until the story or controls change.',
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

export const FilterPicker = {
  play: ({ canvasElement }: { canvasElement: HTMLElement }) => {
    canvasElement
      .querySelector<HTMLButtonElement>('button[name=filters]')
      ?.click()
  },
}
export const Actions = {
  args: { search: 'project' },
  play: ({ canvasElement }: { canvasElement: HTMLElement }) => {
    canvasElement
      .querySelector<HTMLButtonElement>('button[name=actions]')
      ?.click()
  },
}
export const Filters = { args: { search: ':audio :other' } }
export const MultiWord = { args: { search: 'project !issues design' } }
export const WebSearch = { args: { search: ':web design systems' } }
export const Sources = { args: { search: ':bookmarks' } }
