import { Autocomplete } from '@base-ui/react/autocomplete'
import { Input } from '@/components/ui/input'
import { ElementIcon } from './Element'

export type AbilityOption = { label: string; element: string }

type Props = {
  options: AbilityOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
}

/** Type freely or pick from a list that can show the element icon. */
export function AbilityInput({ options, value, onChange, placeholder, required }: Props) {
  const find = (text: string) => options.find((o) => o.label.toLowerCase() === text.trim().toLowerCase())
  const selected = find(value)
  return (
    <Autocomplete.Root
      items={options}
      value={value}
      onValueChange={onChange}
      openOnInputClick
      itemToStringValue={(o: AbilityOption) => o.label}
      // Once something is picked, opening the list again offers everything.
      filter={(o: AbilityOption, query: string) => !!find(query) || o.label.toLowerCase().includes(query.trim().toLowerCase())}
    >
      <div className="relative">
        {selected && <ElementIcon element={selected.element} className="absolute top-1/2 left-2 size-5 -translate-y-1/2" />}
        <Autocomplete.Input
          required={required}
          placeholder={placeholder}
          render={<Input className={selected ? 'pl-9' : ''} />}
        />
      </div>
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="z-50">
          <Autocomplete.Popup className="max-h-64 w-(--anchor-width) overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md data-empty:hidden">
            <Autocomplete.List>
              {(o: AbilityOption) => (
                <Autocomplete.Item
                  key={o.label}
                  value={o}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <ElementIcon element={o.element} />
                  {o.label}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
