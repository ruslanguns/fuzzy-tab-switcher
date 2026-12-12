type ToggleProps = {
  name: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SettingToggle({ name, label, checked, onChange }: ToggleProps) {
  return (
    <label class='flex min-h-10 cursor-pointer items-center justify-between gap-3 py-1.5'>
      {label}
      <input
        type='checkbox'
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        class='setting-switch'
      />
    </label>
  )
}
