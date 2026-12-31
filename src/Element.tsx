import { ELEMENTS } from './lib/types'

/** Border and background for anything belonging to an element. Typed so none can be missed. */
export const ELEMENT_TINT: Record<(typeof ELEMENTS)[number], string> = {
  None: 'border-zinc-500/40 bg-zinc-500/5',
  Fire: 'border-red-500/50 bg-red-500/10',
  Water: 'border-blue-500/50 bg-blue-500/10',
  Wind: 'border-green-500/50 bg-green-500/10',
  Earth: 'border-amber-700/70 bg-amber-700/15',
  Light: 'border-yellow-100/50 bg-yellow-100/10',
  Dark: 'border-violet-600/60 bg-violet-600/15',
  Life: 'border-pink-500/50 bg-pink-500/10',
  Prismatic: 'border-white/40 bg-linear-to-r from-red-500/15 via-green-500/15 to-violet-500/15',
}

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
