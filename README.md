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
- **Local by default**. Optional sources ask for separate permissions. Web search is off until you choose a provider. See [PRIVACY.md](PRIVACY.md).

## Search and act

Try `github pull 45` to combine words from the title and address in any order, or `github !issues` to exclude a literal substring. Matching ignores accents. For a word of 4–32 letters, one typo can match a whole word if fuzzy matching fails. Exact terms take priority. Configure typo tolerance, ranking, initial filters and recent-tab scope under **Settings → Search**.

| Filter | Results |
| --- | --- |
| `:audio`, `:muted`, `:pinned`, `:sleeping` | Playing audio, muted, pinned or unloaded tabs |
| `:here`, `:other` | This window or other windows within your search scope |
| `:recent` | Tabs with recent activity in the switcher |
| `:duplicates` | Repeated HTTP or HTTPS addresses in your search scope |

Combine filters, for example `youtube :audio :other`. **Actions** lists filters supported by the current browser and offers copy, pin, mute, duplicate, move and close. Mark multiple tabs with Ctrl or ⌘ + click. Marks persist when changing the query. Review the addresses before confirming a close. Pinned tabs are protected. **Review duplicates** considers the current results and also keeps the most recently accessed copy in each group. If no access time is available, the first copy stays open. Ignoring tracking parameters is opt-in. Fragments, other query parameters and Firefox containers remain distinct.

**Actions → Workspaces** previews the current window's eligible addresses before saving a named local session. Select a saved workspace to open only missing addresses or delete it. Restoring opens background tabs in the current window. It does not recreate cookies, navigation stacks or window layouts.

**Actions → Sources** offers separate, revocable access to bookmarks, seven days of browser history and recently closed tabs on Chrome and Firefox. Type `:bookmarks docs`, `:history docs` or `:closed docs` and press Enter to open that source. These permissions are omitted from the Safari build. Workspaces and sources are unavailable in private windows.

To search the web, choose a provider under **Settings → Search**, then type `:web your query` and press Enter. Review the query and submit the provider form to send it. Typing alone never contacts the provider.

## Shortcuts

| Shortcut                                    | Action                         |
| :------------------------------------------ | :----------------------------- |
| <kbd>Alt</kbd>+<kbd>K</kbd>                 | Open / close the switcher      |
| <kbd>Alt</kbd>+<kbd>Q</kbd>                 | Switch to the previous tab     |
| <kbd>↑</kbd> <kbd>↓</kbd> · <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Move the selection. Tab leaves the list at either end |
| <kbd>Enter</kbd>                            | Go to the selected tab         |
| <kbd>Esc</kbd>                              | Close                          |

Inside the search box, use **Ctrl + .** to show Actions, **Ctrl + Space** to mark a result, and **Ctrl + ↓ / ↑** to cycle recent tabs. Use ⌘ on macOS. Enter switches tabs and Escape cancels the cycle. Under **Settings → Keyboard**, select a local action and press a new combination, or press Delete to clear it. These bindings only work while the search box has focus.

The browser manages the two global shortcuts separately.

- **Firefox** — Choose **Edit** beside either action, pick a modifier and enter a letter or digit. Select **Save shortcut**. The popup checks the assignment with Firefox and updates the footer. Press **Esc** to cancel. **Manage shortcuts** opens the full browser editor for other key combinations.
- **Chrome** — Choose **Manage shortcuts** to open the browser editor directly. Find Fuzzy Tab Switcher, change the combination and reopen the popup.
- **Safari** — The suggested macOS shortcuts are <kbd>⌘</kbd>+<kbd>K</kbd> and <kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd>. Safari 26 and later lets you change them under **Safari → Settings → Extensions → Fuzzy Tab Switcher**.

The editor prevents assigning the same combination to both actions. Other applications and the operating system may still reserve a combination. Test it outside the popup after saving. Restoring popup preferences leaves browser shortcuts unchanged.

The popup shows **Not assigned** for an empty shortcut and **Unavailable** when the browser does not report a command. Keep the toolbar icon accessible if you clear the shortcut that opens the popup.

## Settings

Open **Settings** from the footer. Press **Esc** to return to the same search.

- **Appearance** controls the theme, popup language, row density, URLs, site icons, audio indicators and shortcut hints. Hiding URLs keeps them searchable.
- **Search** chooses which windows to include and how to order the initial list. Add an alias such as `gh` for `github.com` and type `gh` to see just that domain and its subdomains. Exclusions take precedence over aliases.
- **Keyboard** shows the browser's assignments. Turn off Tab navigation to reach Settings directly with Tab and use the arrow keys to navigate results.

Preferences are saved locally. Restoring defaults also clears aliases and exclusions after confirmation. It leaves browser shortcuts, optional permissions, saved workspaces and recent tab activity intact.

## Install

Download the zip for your browser from the [latest release](https://github.com/ruslanguns/fuzzy-tab-switcher/releases/latest), or [build it yourself](#development), then load it:

- **Chrome / Brave / Edge**: `chrome://extensions` → enable *Developer mode* → *Load unpacked* → select `dist/chrome`.
- **Firefox**: `about:debugging` → *This Firefox* → *Load Temporary Add-on…* → select `dist/firefox/manifest.json` (removed when Firefox restarts).
- **Safari**: `xcrun safari-web-extension-converter dist/safari`, then build and run it in Xcode.

## Development

Use Node.js 24.22.1 or later in the 24.x line and npm 11. The latest Selenium driver requires a recent Node patch. The development-only css-what override keeps the selector parser current until the linter and prerender plugin update their dependency ranges.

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

Run `npm run check` for Biome, strict TypeScript checks on migrated modules and Vitest. Run `npm run bench` to measure search time on synthetic tab sets without rendering. After a Chromium build, run `node tests/performance.mjs` to sample opening, typing and scrolling with 100–5,000 synthetic tabs. Each pair reports median and p95 milliseconds through two animation frames.

For the Chromium keyboard and accessibility checks, run `npx playwright install chromium` once, then `npm run test:browser`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing Chromium binary. The tests open the built popup page in an isolated profile, exercise English and Spanish in both themes and run axe. They also check the shortcut settings link, 200% text sizing, forced colors and English fallback with right-to-left titles. They do not cover native extension shortcuts or screen readers.

### Firefox and Safari checks

- `npm run test:firefox` runs Firefox with geckodriver. Set `FIREFOX_BIN` and `GECKODRIVER` for custom locations. It also installs a disposable copy of the extension in a temporary profile, changes both commands through the popup and checks Firefox's assignments after reloading.
- `npm run test:safari` uses SafariDriver on macOS. Enable **Allow Remote Automation** in Safari's developer settings first. The macOS CI job also packages the Safari extension with Xcode and builds the unsigned app.

Both WebDriver runs load the compiled popup on an isolated loopback origin with test tabs, commands and storage. They check the selection controls, translated labels, themes, text enlargement, keyboard navigation and retained settings. Safari's toolbar, permissions, native shortcut assignment and VoiceOver still require testing with the installed extension.

The browser selects translations from `public/_locales` with English as the fallback. Keep message keys and placeholders in sync when adding text.

Built with [Preact](https://preactjs.com) + Signals, [Tailwind CSS](https://tailwindcss.com) and [Vite](https://vite.dev).

### Interactive design system

Run `npm run storybook` and open [localhost:6006](http://localhost:6006), or use the [published catalog](https://ruslanguns.github.io/fuzzy-tab-switcher/).

- Start in **Screens → Switcher → Playground**. Search for `project`, use the arrow keys and press Enter. The catalog simulates tab activation, closing and shortcut management. It uses synthetic tabs and in-memory settings.
- Open **Screens → Settings → Keyboard**, select **Edit**, choose a modifier and a letter, then **Try shortcut**. Return to the search to see the updated keycaps. The demo keeps the assignment in memory.
- Select English or Spanish and a theme in the toolbar. These choices stand in for the browser language and system theme. In the popup, open Settings and press Escape to return to the same search. Changing story controls resets the demo.
- Explore **Patterns**, **Components** and **Foundations** for domain rules, keyboard labels, site icons, switches and the shared CSS tokens. Use **Docs** for usage notes and **Accessibility** for automated checks.

Keep stories in `stories/` and import the production components. Use local fixtures for browser data. Run `npm run test:storybook` with Chromium installed to build and exercise the static catalog under the Pages path. Set `FTS_SCREENSHOTS=1` to capture examples in `output/playwright/`.

`npm run build:storybook` writes to `storybook-static/`. The Pages workflow publishes this directory after the catalog tests pass on `main`. Pull requests run the tests without publishing. The browser packages use separate build entries and contain no Storybook runtime.

## License

[MIT](LICENSE) © [Ruslan Gonzalez](https://x.com/ruslanguns)
