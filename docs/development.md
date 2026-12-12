# Install and develop

## Install

Download the zip for your browser from the [latest release](https://github.com/ruslanguns/fuzzy-tab-switcher/releases/latest), or [build it yourself](#development), then load the extracted folder for your browser. The paths below assume a local build.

- **Chrome / Brave / Edge** — `chrome://extensions` → enable *Developer mode* → *Load unpacked* → select `dist/chrome`.
- **Firefox** — `about:debugging` → *This Firefox* → *Load Temporary Add-on…* → select `dist/firefox/manifest.json` (removed when Firefox restarts).
- **Safari** — `xcrun safari-web-extension-converter dist/safari`, then build and run it in Xcode.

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

Run `npm run check` for Biome, strict TypeScript checks on migrated modules and Vitest. Run `npm run bench` to measure search time on synthetic tab sets without rendering. After a Chromium build, run `node tests/performance.mjs` to sample opening, typing, scrolling and opening the filter picker with 100–5,000 synthetic tabs. Each pair reports median and p95 milliseconds through two animation frames.

For the Chromium keyboard and accessibility checks, run `npx playwright install chromium` once, then `npm run test:browser`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing Chromium binary. The tests open the built popup page in an isolated profile, exercise English and Spanish in both themes and run axe. They also check the shortcut settings link, 200% text sizing, forced colors and English fallback with right-to-left titles. They do not cover native extension shortcuts or screen readers.

### Firefox and Safari checks

- `npm run test:firefox` runs Firefox with geckodriver. Set `FIREFOX_BIN` and `GECKODRIVER` for custom locations. It also installs a disposable copy of the extension in a temporary profile, changes both commands through the popup and checks Firefox's assignments after reloading.
- `npm run test:safari` uses SafariDriver on macOS. Enable **Allow Remote Automation** in Safari's developer settings first. The macOS CI job also packages the Safari extension with Xcode and builds the unsigned app.

Both WebDriver runs load the compiled popup on an isolated loopback origin with test tabs, commands and storage. They check the selection controls, translated labels, themes, text enlargement, keyboard navigation and retained settings. Safari's toolbar, permissions, native shortcut assignment and VoiceOver still require testing with the installed extension.

The browser selects translations from `public/_locales` with English as the fallback. Keep message keys and placeholders in sync when adding text.

Built with [Preact](https://preactjs.com) + Signals, [Tailwind CSS](https://tailwindcss.com) and [Vite](https://vite.dev).

### Interactive design system

Run `npm run storybook` and open [localhost:6006](http://localhost:6006), or use the [published catalog](https://ruslanguns.github.io/fuzzy-tab-switcher/).

- Start in **Screens → Switcher → Playground**. Search for `project`, use the arrow keys and press Enter. Press Ctrl + . to search for actions or type `:` to see filters. The catalog simulates tab activation, closing and shortcut management. It uses synthetic tabs and in-memory settings.
- Open **Screens → Settings → Keyboard**, select **Edit**, choose a modifier and a letter, then **Try shortcut**. The updated keycaps appear in Keyboard. The demo keeps the assignment in memory.
- Select English or Spanish and a theme in the toolbar. These choices stand in for the browser language and system theme. In the popup, open Settings and press Escape to return to the same search. Changing story controls resets the demo.
- Explore **Patterns**, **Components** and **Foundations** for domain rules, keyboard labels, site icons, switches and the shared CSS tokens. Use **Docs** for usage notes and **Accessibility** for automated checks.

Keep stories in `stories/` and import the production components. Use local fixtures for browser data. Run `npm run test:storybook` with Chromium installed to build and exercise the static catalog under the Pages path. Set `FTS_SCREENSHOTS=1` to capture examples in `output/playwright/`.

`npm run build:storybook` writes to `storybook-static/`. The Pages workflow publishes this directory after the catalog tests pass on `main`. Pull requests run the tests without publishing. The browser packages use separate build entries and contain no Storybook runtime.
