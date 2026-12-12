#!/usr/bin/env bash
# Run from a trusted checkout. The default only checks a published release.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
mode=${1:-verify}
export VERSION=${2:?Usage: bash scripts/distribute.sh verify VERSION}
[[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ || ( $mode == status && $VERSION =~ ^[0-9]+\.[0-9]+$ ) ]]
export GITHUB_REPOSITORY=ruslanguns/fuzzy-tab-switcher
export STORE=safari PREFIX=fuzzy-tab-switcher SAFARI_APP_NAME=FuzzyTabSwitcher
export STORE_LISTING_DIR="$PWD/store" SAFARI_USE_EXTENSION_ICON=true
export SAFARI_BUNDLE_ID=dev.ruso.FuzzyTabSwitcher
export FINGERPRINT=994F16D9E7E32D68818328BB18687CD4DFDC68D4

# The Chrome probe and store jobs must use one reviewed revision.
pin=$(awk -F@ '/uses: ruslanguns\/ci-templates\/publish-extension@/ {print $2}' .github/workflows/stores.yml | sort -u)
[[ $pin =~ ^[a-f0-9]{40}$ ]]
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git init -q "$work"
git -C "$work" fetch -q --depth=1 https://github.com/ruslanguns/ci-templates.git "$pin"
git -C "$work" checkout -q --detach "$pin"
deliver() { MODE="$1" node "$work/publish-extension/run.mjs"; }

export_installer() {
  [[ $(uname -s) == Darwin && $(node -p "require('./package.json').version") == "$VERSION" ]]
  : "${APPLE_TEAM_ID:?}"
  npm run package:safari
  bash "$work/publish-extension/safari.sh" export \
    "$PWD/$PREFIX-v$VERSION-safari.zip" "$VERSION" "$1"
}

case "$mode" in
  listing) node scripts/store-sheet.mjs "$work/publish-extension/listing.mjs" "$VERSION"; exit ;;
  export) export_installer "$PWD/$PREFIX-v$VERSION-safari.pkg"; exit ;;
  status) deliver status; exit ;;
  verify) ;;
  safari|all)
    [[ $(uname -s) == Darwin ]] || { echo 'Use a trusted Mac.' >&2; exit 1; }
    [[ ${3:-} == --tested-and-covered ]] || { echo 'Confirm manual tests and capacity first.' >&2; exit 1; }
    : "${APPLE_TEAM_ID:?}" "${ASC_KEY_PATH:?}"
    [[ -z ${ASC_PASS_PREFIX+x} ]] || { echo 'Use pass only for local status.' >&2; exit 1; }
    for tool in xcodebuild fastlane gh gpg python3 node; do command -v "$tool" >/dev/null; done
    gpg --list-keys "$FINGERPRINT" >/dev/null
    export CONFIRM_VERSION="$VERSION"
    if [[ $mode == all ]]; then
      [[ -z $(git status --porcelain) ]]
      sha=$(git rev-parse HEAD)
      [[ $(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha) == "$sha" ]]
      [[ $(node -p "require('./package.json').version") == "$VERSION" ]]
      status=$(deliver status)
      echo "$status"
      case "$status" in
        "safari $VERSION — absent"|"safari $VERSION — draft") ;;
        *) echo 'Resolve the Safari listing before starting a release.' >&2; exit 1 ;;
      esac
      export_installer "$work/verified.pkg"
      url=$(gh workflow run release.yml --repo "$GITHUB_REPOSITORY" --ref main \
        -f tested_sha="$sha" -f manual_tests=true -f covered=true -f destination=stores)
      echo "$url"
      id=${url##*/}
      [[ $id =~ ^[0-9]+$ ]] || { echo 'Check the run in Actions. Resume with safari after publication.' >&2; exit 1; }
      gh run watch "$id" --repo "$GITHUB_REPOSITORY" --exit-status --interval 15
    fi
    ;;
  *) echo 'Choose listing, verify, status, export, safari or all.' >&2; exit 1 ;;
esac
if ! git show-ref --verify --quiet "refs/tags/v$VERSION"; then
  git fetch -q https://github.com/ruslanguns/fuzzy-tab-switcher.git "refs/tags/v$VERSION:refs/tags/v$VERSION"
fi
if [[ $mode == verify ]]; then deliver verify; else deliver submit; fi
