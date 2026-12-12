<div align="center">

<img src="public/icons/128.png" width="96" alt="Fuzzy Tab Switcher logo" />

# Fuzzy Tab Switcher

**Find any open tab in a few keystrokes.**<br />
Press <kbd>Alt</kbd>+<kbd>K</kbd>, type a few letters, hit <kbd>Enter</kbd>. Works across every window.

[![Release](https://img.shields.io/github/v/release/ruslanguns/fuzzy-tab-switcher?style=flat-square)](https://github.com/ruslanguns/fuzzy-tab-switcher/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
![Chrome · Firefox · Safari](https://img.shields.io/badge/Chrome%20·%20Firefox%20·%20Safari-supported-success?style=flat-square)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshot-dark.png" />
  <img src="docs/images/screenshot-light.png" width="500" alt="Fuzzy Tab Switcher popup searching for “tabs”" />
</picture>

</div>

## Features

- **Fuzzy search** over tab titles and URLs, with matched characters highlighted.
- **All windows at once**: switching to a tab focuses its window.
- **Smart ordering**: best match first, ties broken by most recently used.
- **Quick switch** back to your previous tab with <kbd>Alt</kbd>+<kbd>Q</kbd>.
- **Light, dark or system theme.**
- **Private by design**: no network requests, only the `tabs` and `storage` permissions. See [PRIVACY.md](PRIVACY.md).

## Shortcuts

| Shortcut                                    | Action                         |
| :------------------------------------------ | :----------------------------- |
| <kbd>Alt</kbd>+<kbd>K</kbd>                 | Open / close the switcher      |
| <kbd>Alt</kbd>+<kbd>Q</kbd>                 | Switch to the previous tab     |
| <kbd>↑</kbd> <kbd>↓</kbd> · <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Move the selection. Tab leaves the list at either end |
| <kbd>Enter</kbd>                            | Go to the selected tab         |
| <kbd>Esc</kbd>                              | Close                          |

In Safari on macOS they are <kbd>⌘</kbd>+<kbd>K</kbd> and <kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd>. If a shortcut conflicts with another app, click the toolbar icon and choose **Settings → Keyboard → Manage shortcuts**. In Chrome and Firefox, this opens the browser's shortcut editor. Select Fuzzy Tab Switcher, assign an available combination, then reopen the popup to check it. In Safari 26 or later, use **Safari → Settings → Extensions**.

The popup shows **Not assigned** for an empty shortcut and **Unavailable** when the browser does not report a command. Keep the toolbar icon accessible if you clear the shortcut that opens the popup.

## Settings

Open **Settings** from the footer. Press **Esc** to return to the same search.

- **Appearance** controls the theme, popup language, row density, URLs, site icons, audio indicators and shortcut hints. Hiding URLs keeps them searchable.
- **Search** chooses which windows to include and how to order the initial list. Add an alias such as `gh` for `github.com` and type `gh` to see just that domain and its subdomains. Exclusions take precedence over aliases.
- **Keyboard** shows the browser's assignments. Turn off Tab navigation to reach Settings directly with Tab and use the arrow keys to navigate results.

Preferences are saved locally. Restoring defaults also clears aliases and exclusions after confirmation. It leaves browser shortcuts and recent tab activity intact.

## Install

Download the zip for your browser from the [latest release](https://github.com/ruslanguns/fuzzy-tab-switcher/releases/latest), or [build it yourself](#development), then load it:

- **Chrome / Brave / Edge**: `chrome://extensions` → enable *Developer mode* → *Load unpacked* → select `dist/chrome`.
- **Firefox**: `about:debugging` → *This Firefox* → *Load Temporary Add-on…* → select `dist/firefox/manifest.json` (removed when Firefox restarts).
- **Safari**: `xcrun safari-web-extension-converter dist/safari`, then build and run it in Xcode.

## Development

Use Node.js 24 and npm.

```bash
git clone https://github.com/ruslanguns/fuzzy-tab-switcher.git
cd fuzzy-tab-switcher
npm ci
npm run build:chrome   # or build:firefox / build:safari → dist/<browser>
```

| Script                       | Purpose                                  |
| :--------------------------- | :--------------------------------------- |
| `npm run build:<browser>`    | Build into `dist/<browser>`              |
| `npm run package:<browser>`  | Build and zip for distribution           |
| `npm run lint` / `lint:fix`  | Lint and format with Biome               |

Run `npm run check` for Biome, strict TypeScript checks on migrated modules and Vitest. Run `npm run bench` to measure search time on synthetic tab sets without rendering.

For the Chromium keyboard and accessibility checks, run `npx playwright install chromium` once, then `npm run test:browser`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing Chromium binary. The tests open the built popup page in an isolated profile, exercise English and Spanish in both themes and run axe. They also check the shortcut settings link, 200% text sizing, forced colors and English fallback with right-to-left titles. They do not cover native extension shortcuts or screen readers.

The browser selects translations from `public/_locales` with English as the fallback. Keep message keys and placeholders in sync when adding text.

Built with [Preact](https://preactjs.com) + Signals, [Tailwind CSS](https://tailwindcss.com) and [Vite](https://vite.dev).

### Interactive design system

Run `npm run storybook` and open [localhost:6006](http://localhost:6006), or use the [published catalog](https://ruslanguns.github.io/fuzzy-tab-switcher/).

- Start in **Screens → Switcher → Playground**. Search for `project`, use the arrow keys and press Enter. The catalog simulates tab activation, closing and shortcut management. It uses synthetic tabs and in-memory settings.
- Select English or Spanish and a theme in the toolbar. These choices stand in for the browser language and system theme. In the popup, open Settings and press Escape to return to the same search. Changing story controls resets the demo.
- Explore **Patterns**, **Components** and **Foundations** for domain rules, keyboard labels, site icons, switches and the shared CSS tokens. Use **Docs** for usage notes and **Accessibility** for automated checks.

Keep stories in `stories/` and import the production components. Use local fixtures for browser data. Run `npm run test:storybook` with Chromium installed to build and exercise the static catalog under the Pages path. Set `FTS_SCREENSHOTS=1` to capture examples in `output/playwright/`.

`npm run build:storybook` writes to `storybook-static/`. The Pages workflow publishes this directory after the catalog tests pass on `main`. Pull requests run the tests without publishing. The browser packages use separate build entries and contain no Storybook runtime.

## License

[MIT](LICENSE) © [Ruslan Gonzalez](https://x.com/ruslanguns)
