import { render } from 'preact'
import browser from 'webextension-polyfill'
import { App } from './components/popup/App'
import { setSystemTranslator } from './i18n'
import './styles/main.css'

setSystemTranslator((key, value) => browser.i18n.getMessage(key, value))
render(<App />, document.getElementById('app'))
