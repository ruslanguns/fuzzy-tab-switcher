# Extension releases

Test Chrome and Firefox on the release commit. The Safari ZIP is an input for the separate Mac build. Test the native extension before submitting it to Apple. Check Actions capacity before dispatch. [Prepare extension release](../.github/workflows/release.yml) accepts the full SHA and a destination.

| Destination | Result |
| --- | --- |
| `verify` (default) | Build and validate the three ZIPs. No upload. |
| `draft` | Sign checksums and compare all five downloaded draft files. |
| `github` | Publish the verified release and generated notes. |
| `stores` | Publish on GitHub and dispatch Chrome and Firefox independently. |

The release has ten combined Linux timeout minutes and at most 2 MiB of temporary files for one day. [Store delivery](../.github/workflows/stores.yml) adds up to three Linux minutes per destination. Use its `status` mode to check progress or `submit` for one failed store. Check the original submission first. Store review runs outside Actions.

## Check Chrome access without a stored key

Link the publisher service account and restrict Google federation to this repository's manual `stores.yml` workflow on `main` in the protected `chrome` environment. In that environment, set variables `CHROME_WIF_PROVIDER` and `CHROME_SERVICE_ACCOUNT`, plus secret `CHROME_PUBLISHER_ID`.

Run **Extension stores** on `main` with a known published version, mode `status`, target `chrome` and confirmed allowance. The original `chrome-oidc-status` probe remains available. Both use a five-minute read-only token. Expect `published` for the live version. Verification checks all three archives once without store credentials.

If Chrome already received the ZIP, check **Package → Draft** and save any required privacy updates. To request review without another upload, dispatch `submit` for `chrome` only. Enter the same verified version in `version` and `chrome_draft`. The API cannot inspect an unsubmitted draft. Leave `chrome_draft` empty for normal releases.

## One-time setup for delivery

- **Chrome** — use the same federation setup as the status check. Only an enabled `submit` dispatch requests a separate write token. No service account key is stored. The Chrome Web Store also serves Brave.
- **Firefox** — set `AMO_ISSUER` and `AMO_SECRET` as secrets in `firefox`. Reviewers receive the tagged source. To reproduce, use Node 24, run `npm ci`, then `npm run package:firefox` on Linux with zip installed.
- **GitHub** — keep the release key in `DEFAULT` and the matching armored public key in `EXTENSION_PUBLIC_KEY`. Test both store lookups with `status` before setting repository variable `STORES_READY=true`.
- **Safari** — on a trusted Mac configure Xcode signing for the app and extension, Mac Installer Distribution, fastlane and the [App Store Connect API key](https://docs.fastlane.tools/app-store-connect-api/). Export `ASC_KEY_PATH` (absolute fastlane JSON path) and `APPLE_TEAM_ID`. Import the trusted public release key into GPG. Verify the listing for `dev.ruso.FuzzyTabSwitcher`.

## English and Spanish listings

Update [listing.json](../store/listing.json) with each version. Keep both languages, notes, captions and permission explanations together. After a UI change, run `npm run build:chrome` and `node scripts/store-screenshots.mjs` with Playwright Chromium installed. Review both languages and the global [promo images](../store/promo) before committing. Use `node scripts/store-screenshots.mjs --promo-only` to refresh just the tile and marquee.

Run `bash scripts/distribute.sh listing 1.2.0` after building Chrome. Open `dist/Ficha.html` in a browser to copy the combined or individual descriptions and save each PNG. Plain text is available in `dist/EN-ES.txt`, `dist/en.txt` and `dist/es.txt`. The release job checks the same inputs and prints the localized Chrome dashboard fields with links to the screenshots and promotional images. Apply changes in **Store listing** and **Privacy** before requesting review. A confirmed draft needs no new upload.

Firefox submission syncs both translations and fills missing gallery entries. Review any existing images manually before replacing them. Safari uses the same copy with Mac-specific instructions and renders the app icon from the packaged logo. Supply native Mac screenshots separately in App Store Connect.

## Check Safari from Linux or macOS

For a read-only check with Node 24 and pass, omit `ASC_KEY_PATH`. Replace the example prefix with the one containing `issuer-id`, `distribution/key-id` and `distribution/private-key`. Keep the administration key separate.

```sh
ASC_PASS_PREFIX=example/apple bash scripts/distribute.sh status 1.0
```

`draft` means the matching version is in preparation. `blocked` means another draft exists. Align that version with the candidate before starting delivery. This lookup never uploads a build.

## Run from the Mac

Use Node 24, Python 3.10+, GPG and an authenticated GitHub CLI. Replace the sample version with the reviewed release.

```sh
bash scripts/distribute.sh verify 1.1.2
bash scripts/distribute.sh status 1.1.2
bash scripts/distribute.sh export 1.2.0
```

With dependencies installed and `APPLE_TEAM_ID` set, `export` builds and checks a new signed installer locally without submitting it. Move the package out of the checkout before release.

For a joint release after all three browsers pass, `bash scripts/distribute.sh all VERSION --tested-and-covered` checks a signed Safari export before dispatching from a clean tested main checkout, waits locally for GitHub publication and submits Safari from the signed ZIP. Chrome and Firefox have separate jobs. To submit Safari alone from an existing published version, replace `all` with `safari`. Apple still reviews the app. No public workflow executes on your Mac.
