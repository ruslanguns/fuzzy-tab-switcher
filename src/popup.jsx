import { render } from 'preact'
import browser from 'webextension-polyfill'
import { App } from './components/popup/App'
import { t } from './i18n'
import './styles/main.css'

document.documentElement.lang = t('language')
document.documentElement.dir = browser.i18n.getMessage('@@bidi_dir') || 'ltr'
render(<App />, document.getElementById('app'))
