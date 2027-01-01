import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ElementIcon } from './Element'
import { ELEMENTS } from './lib/types'
import { NO_FILTERS, type Filters, type Sort } from './lib/view'
import { StatusDot } from './tones'

const STATUSES = [
  ['ready', 'Ready now'],
  ['mobius', 'Ready on Mobius Day'],
  ['maxed', 'Maxed'],
  ['short', 'Needs fodder'],
  ['unknown', 'Too many to check'],
  ['fast', 'Fast learner'],
  ['none', 'No ability'],
] as const

type Props = { filters: Filters; onChange: (filters: Filters) => void }

export function CardFilters({ filters, onChange }: Props) {
  const set = (changes: Partial<Filters>) => onChange({ ...filters, ...changes })
  const toggle = (element: string) =>
    set({
      elements: filters.elements.includes(element)
        ? filters.elements.filter((e) => e !== element)
        : [...filters.elements, element],
    })

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Label className="grid min-w-48 flex-1 gap-1.5">
          Search
          <Input type="search" placeholder="Ability or card name" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
        </Label>
        <Label className="grid gap-1.5">
          Status
          {/* Not a native select: its options couldn't show the colours. */}
          <Select value={filters.status} onValueChange={(status) => set({ status: status as Filters['status'] })}>
            <SelectTrigger className="min-w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">All</SelectItem>
              {STATUSES.map(([tone, label]) => (
                <SelectItem key={tone} value={tone}>
                  <StatusDot tone={tone} />
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Label>
        <Label className="grid gap-1.5">
          Rarity
          <NativeSelect value={filters.rarity} onChange={(e) => set({ rarity: Number(e.target.value) })}>
            <NativeSelectOption value={0}>All</NativeSelectOption>
            {[1, 2, 3, 4, 5].map((n) => <NativeSelectOption key={n} value={n}>{n}★</NativeSelectOption>)}
          </NativeSelect>
        </Label>
        <Label className="grid gap-1.5">
          Sort
          <NativeSelect value={filters.sort} onChange={(e) => set({ sort: e.target.value as Sort })}>
            <NativeSelectOption value="ready">Ready first</NativeSelectOption>
            <NativeSelectOption value="ability">Ability A–Z</NativeSelectOption>
            <NativeSelectOption value="element">Element</NativeSelectOption>
            <NativeSelectOption value="rarity">Rarity, high to low</NativeSelectOption>
          </NativeSelect>
        </Label>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <div role="group" aria-label="Element" className="flex flex-wrap gap-1">
          {ELEMENTS.map((element) => {
            const on = filters.elements.includes(element)
            return (
              <button
                key={element}
                type="button"
                aria-pressed={on}
                aria-label={element}
                title={element}
                onClick={() => toggle(element)}
                className={`cursor-pointer rounded-full p-0.5 transition outline-none focus-visible:ring-2 focus-visible:ring-ring ${on ? 'scale-110 opacity-100' : 'opacity-35 hover:opacity-70'}`}
              >
                <ElementIcon element={element} className="size-7" />
              </button>
            )
          })}
        </div>
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => onChange({ ...NO_FILTERS, sort: filters.sort })}>
          Clear filters
        </Button>
      </div>
    </div>
  )
}
