import { screens } from './Demo'

export default {
  ...screens,
  title: 'Screens/Settings',
  parameters: {
    ...screens.parameters,
    docs: {
      description: {
        component:
          'Change a preference and press Escape to see the result. The toolbar simulates system appearance and browser language. Edit either shortcut, save, then return to the search to see its keycaps. Changes stay in this demo.',
      },
    },
  },
}
export const Appearance = { args: { page: 'appearance' } }
export const Search = { args: { page: 'searchPrefs' } }
export const Keyboard = { args: { page: 'keyboard', mac: true } }
export const SaveError = { args: { page: 'appearance', state: 'saveError' } }
