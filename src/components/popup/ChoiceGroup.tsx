type ChoiceProps<T extends string> = {
  name: string
  label: string
  options: readonly T[]
  value: T
  format: (option: T) => string
  onChange: (option: T) => void
}

export function ChoiceGroup<T extends string>({
  name,
  label,
  options,
  value,
  format,
  onChange,
}: ChoiceProps<T>) {
  return (
    <fieldset class='min-w-0 py-1.5'>
      <legend class='sr-only'>{label}</legend>
      <div class='flex flex-wrap items-center justify-between gap-2'>
        <span aria-hidden='true'>{label}</span>
        <div class='flex min-w-0 flex-wrap gap-0.5 rounded-lg bg-muted p-1'>
          {options.map((option) => (
            <label
              key={option}
              class='relative min-w-0 flex-auto cursor-pointer'
            >
              <input
                type='radio'
                name={name}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                class='peer sr-only'
              />
              <span class='block rounded-md px-2.5 py-1.5 text-center text-xs font-medium wrap-anywhere text-muted-foreground peer-checked:bg-background peer-checked:text-match peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-ring'>
                {format(option)}
              </span>
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  )
}
