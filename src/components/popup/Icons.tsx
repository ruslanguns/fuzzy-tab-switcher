export function SearchIcon() {
  return (
    <svg
      aria-hidden='true'
      width='20'
      height='20'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
    >
      <circle cx='11' cy='11' r='8' />
      <path d='m21 21-4.3-4.3' />
    </svg>
  )
}

export function BackIcon() {
  return (
    <svg
      aria-hidden='true'
      width='18'
      height='18'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path d='M19 12H5m7-7-7 7 7 7' />
    </svg>
  )
}

export function SettingsIcon() {
  return (
    <svg
      aria-hidden='true'
      width='15'
      height='15'
      viewBox='0 0 24 24'
      stroke='currentColor'
      strokeWidth='1.8'
      fill='none'
      strokeLinejoin='round'
    >
      <path
        d='M9.5 3 10 1h4l.5 2 2.4 1.4 2-.6 2 3.5-1.5 1.5v3L21 14l-2 3.5-2-.5-2.5 1.5L14 21h-4l-.5-2.5L7 17l-2 .5L3 14l1.5-2.2v-3L3 7.3l2-3.5 2 .6Z'
        transform='translate(0 1)'
      />
      <circle cx='12' cy='12' r='3.3' />
    </svg>
  )
}

export function EnterIcon() {
  return (
    <svg
      aria-hidden='true'
      width='13'
      height='13'
      viewBox='0 0 16 16'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path d='M13 3v5a2 2 0 0 1-2 2H3m3-3-3 3 3 3' />
    </svg>
  )
}

export function AudioIcon() {
  return (
    <svg
      aria-hidden='true'
      class='ms-1 inline-block align-text-bottom'
      width='15'
      height='15'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path d='M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14' />
    </svg>
  )
}

const mutedPath = 'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m0-5-5 5'
const pinnedPath = 'M8 3h8l-1 7 4 4H5l4-4z M12 14v7'
const duplicatesPath = 'M9 8h11v13H9z M15 5V3H4v13h2'
const actionPaths = {
  toggle: 'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  quickSwitch: 'M3 8h18l-4-4 M21 16H3l4 4',
  actions: 'M4 5l7 7-7 7 M13 19h8',
  duplicates: duplicatesPath,
  pinned: pinnedPath,
  muted: mutedPath,
  audio: 'M3 9h4l5-5v16l-5-5H3z M16 9a5 5 0 0 1 0 6 M19 6a9 9 0 0 1 0 12',
  here: 'M3 4h18v16H3z M3 9h18 M6 6.5h.1',
  other: 'M3 8h13v13H3z M8 5V3h13v13h-2 M3 12h13',
  recent: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
  sleeping: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  markTab: 'M4 4h16v16H4z M8 12l3 3 6-7',
  copyUrl: duplicatesPath,
  pinTab: pinnedPath,
  muteTab: mutedPath,
  duplicateTab: 'M4 5h16v14H4z M4 8h16 M12 11v5m-2.5-2.5h5',
  moveTo: 'M12 5H4v15h15v-7 M12 12l8-8m-6 0h6v6',
  closeTabs: 'M6 6l12 12M6 18 18 6',
  cleanDuplicates: 'M6 7h12l-1 14H7z M4 7h16 M9 7V3h6v4 M10 11v6m4-6v6',
  nextRecent: 'M5 6l7 7 7-7 M5 12l7 7 7-7',
  previousRecent: 'M5 18l7-7 7 7 M5 12l7-7 7 7',
  workspaces: 'M3 5h7l2 3h9v12H3z',
  sources: 'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
}
export function ActionIcon({ action }: { action: keyof typeof actionPaths }) {
  return (
    <svg
      aria-hidden='true'
      class='shrink-0'
      width='16'
      height='16'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.7'
      strokeLinejoin='round'
      strokeLinecap='round'
    >
      <path d={actionPaths[action]} />
    </svg>
  )
}

export function FilterIcon() {
  return (
    <svg
      aria-hidden='true'
      width='16'
      height='16'
      viewBox='0 0 24 24'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      fill='none'
    >
      <path d='M3 5h18M6 12h12m-9 7h6' />
    </svg>
  )
}
