# Using Fuzzy Tab Switcher

Press **Alt + K** or select the toolbar icon. Start typing, choose with **↑ ↓** and press **Enter** to switch tabs. **Alt + Q** takes you back to the previous tab. Check [Keyboard](#keyboard) if a shortcut is missing.

## Find a tab

| Try | What happens |
| --- | --- |
| `github pull 45` | Matches words in the title or address in any order |
| `github !issues` | Excludes results containing “issues” |
| `:` | Lists filters with descriptions and the number of tabs each would show |
| `project :` | Shows the same choices for tabs matching “project” |

Select the filter icon next to the search field or type `:`. Type part of a filter name and press **Enter**. Keep typing to narrow the results or add another filter. Each filter appears below the search box. Press **Backspace** in an empty box to remove the last filter. **Esc** backs out of the current panel, cancels recent navigation, clears marks or filters, then closes the popup.

<details>
<summary>Filter shortcuts and matching rules</summary>

You can also paste a query such as `youtube :audio :other`.

| Filter | Results |
| --- | --- |
| `:audio`, `:muted` | Tabs playing sound or muted tabs |
| `:pinned`, `:sleeping` | Pinned or unloaded tabs |
| `:here`, `:other` | The current window or other windows. Choosing one replaces the other |
| `:recent` | Tabs used in the last seven days, newest first |
| `:duplicates` | Repeated HTTP or HTTPS addresses in your search scope |

Available filters depend on your browser and search scope. Matching ignores accents and prioritizes exact terms. If fuzzy matching fails, a word of 4–32 letters can match a whole word with one typo. Choose ranking, typo tolerance and initial filters in **Settings → Search**.

</details>

## Act on tabs

With a tab highlighted, press **Tab** or type `>` after a space. Search for an action such as **Mute** or **Move to window**. Choose with the arrows and press Enter. Esc returns to your search.

- **Select several tabs** with Ctrl + Space or Ctrl + click. Marks stay when you change the search.
- **Close tabs** shows a review before closing. Pinned tabs stay open.
- **Review duplicates** works on current results. It also keeps the most recently used copy, or the first if access times are missing. Ignoring tracking parameters is optional. Fragments, other parameters and Firefox containers remain distinct.
- **Workspaces** saves a local list of addresses after preview. Restoring opens only missing pages in background tabs in the current window. Cookies, navigation history and layouts are outside the saved workspace.

## Search other sources

Choose **Filters** and search for a source. You can also paste `:bookmarks docs`, `:history docs` or `:closed docs` and press Enter. Chrome and Firefox ask for separate permissions for bookmarks, seven days of history and recently closed tabs. Revoke each permission in **Sources**. Safari omits these permissions. Private windows disable sources and workspaces.

For web search, choose a provider in **Settings → Search**. Type `:web your query` and press Enter. Review the query before submitting the form. Only submitting sends it to the provider.

## Keyboard

Use ⌘ in place of Ctrl on macOS. Inside the search box, **Ctrl + ↓ / ↑** cycles recent tabs. Press Enter to switch or Esc to cancel. In **Settings → Keyboard**, select a local action and press a new combination, or press Delete to clear it.

The browser manages the two global shortcuts separately.

- **Firefox** — Choose **Edit** beside either action, pick a modifier and enter a letter or digit. Select **Save shortcut**. The popup checks the assignment with Firefox and updates the keycaps in Keyboard. Press **Esc** to cancel. **Manage shortcuts** opens the full browser editor for other key combinations.
- **Chrome** — Choose **Manage shortcuts** to open the browser editor directly. Find Fuzzy Tab Switcher, change the combination and reopen the popup.
- **Safari** — The suggested macOS shortcuts are <kbd>⌘</kbd>+<kbd>K</kbd> and <kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd>. Safari 26 and later lets you change them under **Safari → Settings → Extensions → Fuzzy Tab Switcher**.

The editor prevents assigning the same combination to both actions. Other applications and the operating system may still reserve a combination. Test it outside the popup after saving. Restoring popup preferences leaves browser shortcuts unchanged.

The popup shows **Not assigned** for an empty shortcut and **Unavailable** when the browser does not report a command. Keep the toolbar icon accessible if you clear the shortcut that opens the popup.

## Settings

While the switcher is open, press **Ctrl + ,** (⌘ + , on macOS) or select the gear in the footer. Press **Esc** to return to your search. Hover over a footer icon to see its command. The two browser shortcuts reflect your current assignments.

- **Appearance** controls the theme, popup language, row density, URLs, site icons, tab status icons and shortcut hints. Hiding URLs keeps them searchable.
- **Search** chooses which windows to include and how to order the initial list. Add an alias such as `gh` for `github.com` and type `gh` to see just that domain and its subdomains. Exclusions take precedence over aliases.
- **Keyboard** shows the browser's assignments. By default, Tab opens Actions. Press Tab again to focus the filter button beside the search field. Choose **Results** to step through matches with Tab and Shift + Tab, or **Controls** to move directly to the buttons.

Preferences are saved locally. Restoring defaults also clears aliases and exclusions after confirmation. It leaves browser shortcuts, optional permissions, saved workspaces and recent tab activity intact.
