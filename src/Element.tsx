import { ELEMENTS } from './lib/types'

export function ElementIcon({ element, className = 'size-5' }: { element: string; className?: string }) {
  const name = ELEMENTS.find((e) => e.toLowerCase() === element.toLowerCase())
  if (!name) return null
  return <img src={`/elements/${name.toLowerCase()}.webp`} alt={name} title={name} className={`inline-block shrink-0 ${className}`} />
}

/** A row of icons backed by radio buttons, so keyboard use and "required" come from the browser. */
export function ElementPicker({ value, onChange }: { value: string; onChange: (element: string) => void }) {
  return (
    <fieldset className="col-span-full">
      <legend className="mb-1.5 text-sm font-medium">Element{value && `: ${value}`}</legend>
      <div className="flex flex-wrap gap-1">
        {ELEMENTS.map((element) => (
          <label key={element} className="relative cursor-pointer">
            <input
              type="radio"
              name="element"
              required
              className="peer absolute inset-0 opacity-0"
              checked={value === element}
              onChange={() => onChange(element)}
            />
            <span className="pointer-events-none relative block rounded-full p-0.5 opacity-35 transition peer-checked:scale-110 peer-checked:opacity-100 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              <ElementIcon element={element} className="size-7" />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
