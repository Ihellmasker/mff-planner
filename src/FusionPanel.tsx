import { useMemo, useState } from 'react'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { ElementIcon, JobIcon } from './Element'
import { idealPlan, MAX_LEVEL, solveTo, type Source, type Step, type Unit } from './lib/solver'
import { fodderFor } from './lib/status'
import { sourceName, type OwnedCard } from './lib/types'

const describe = (u: Unit & { shop?: boolean }) => `${u.rarity}★ ${sourceName(u)} Lv${u.level}`

/** "2 × Lv1 + 1 × Lv2" from a list with repeats. */
function group<T>(items: T[], name: (item: T) => string) {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(name(item), (counts.get(name(item)) ?? 0) + 1)
  return [...counts].map(([label, n]) => `${n} × ${label}`).join(' + ')
}

const stepText = (step: Step) =>
  `${step.isMain ? `Main ${step.base.rarity}★ Lv${step.base.level}` : `Level up fodder ${describe(step.base)}`} → Lv${step.base.level + 1}: use ${group(step.materials, describe)}`

/** Collapses identical neighbouring steps into one line with a count. */
function repeats(lines: string[]) {
  const out: [string, number][] = []
  for (const line of lines) {
    const last = out.at(-1)
    if (last?.[0] === line) last[1]++
    else out.push([line, 1])
  }
  return out
}

type Ideal = ReturnType<typeof idealPlan>
type Side = Ideal['main']

type TableProps = { title: string; side: Side; costs: number[]; unit: string; from: number; to: number; slots?: boolean }

function FusionTable({ title, side, costs, unit, from, to, slots }: TableProps) {
  let total: number | undefined = 0
  let used = 0
  const rows = []
  for (let level = from; level < to; level++) {
    const method = side.methods[level]
    const cost: number | undefined = method?.reduce((sum, l) => sum + costs[l], 0)
    total = total === undefined || cost === undefined ? undefined : total + cost
    used += method?.length ?? 0
    rows.push(
      <tr key={level} className="border-t">
        <td className="py-2 pr-4 whitespace-nowrap">{level} → {level + 1}</td>
        <td className="py-2 pr-4">
          {method ? group(method, (l) => `Lv${l} (${Math.round(side.rate(level, l))}% each)`) : 'No rate data'}
        </td>
        <td className="py-2 pr-4">{cost === undefined ? '—' : `${cost} × ${unit}`}</td>
        <td className="py-2 pr-4">{total === undefined ? '—' : `${total} × ${unit}`}</td>
        {slots && <td className="py-2">{total === undefined ? '—' : used}</td>}
      </tr>,
    )
  }
  return (
    <div className="overflow-x-auto">
      <h3 className="font-medium">{title}</h3>
      <table className="w-full text-left text-sm">
        <thead className="text-muted-foreground">
          <tr>
            <th className="py-2 pr-4">Fusion</th>
            <th className="py-2 pr-4">Method</th>
            <th className="py-2 pr-4">Cost</th>
            <th className="py-2 pr-4">Total cost</th>
            {slots && <th className="py-2">Bank slots</th>}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  )
}

/** Highest fodder level the main card's steps need, directly or to make other fodder. */
function fodderLevel(ideal: Ideal, from: number, to: number) {
  let highest = Math.max(ideal.start, ...ideal.main.methods.slice(from, to).flatMap((m) => m ?? []))
  for (let level = ideal.start; level < highest; level++) highest = Math.max(highest, ...(ideal.fodder.methods[level] ?? []))
  return highest
}

type FodderType = Source | 'shop'

export type Toggles = { mobius: boolean; amulet: boolean }

// The toggles are the caller's, so they last while the panel is closed.
type Props = { cards: OwnedCard[]; main: OwnedCard; toggles: Toggles; onToggle: (toggles: Toggles) => void }

export function FusionCheck({ cards, main, toggles: { mobius, amulet }, onToggle }: Props) {
  // Choices belong to the card they were made for; another card starts from its defaults.
  const [choice, setChoice] = useState<{ id?: number; rarity?: number; source?: FodderType }>({})
  const { rarity: chosenRarity = 0, source: chosenSource } = choice.id === main.id ? choice : {}
  const choose = (changes: { rarity?: number; source?: FodderType }) =>
    setChoice({ id: main.id, rarity: chosenRarity, source: chosenSource, ...changes })
  const rarity = Math.max(chosenRarity, main.rarity)

  const result = useMemo(() => {
    const toggles = { mobius, amulet }
    const target = MAX_LEVEL[main.kind][rarity - 1]
    const fodder = fodderFor(main, cards)
    // Default to the type you own when it is all one type, otherwise the main card's.
    const owned = new Set<FodderType>(fodder.map(sourceName))
    const source = chosenSource ?? (owned.size === 1 ? [...owned][0] : sourceName(main))
    const type = source === 'shop' ? { source: 'dropped' as const, shop: true } : { source }
    const ideal = idealPlan(main.kind, main, type, rarity, toggles)
    const stock = fodder.map((c) => ({ ...c, quantity: 1 }))
    const pile = solveTo(main.kind, { source: main.source, shop: main.shop, rarity: main.rarity, level: main.level }, rarity, stock, toggles)
    return { target, fodder, source, ideal, pile }
  }, [cards, main, rarity, chosenSource, mobius, amulet])

  return (
    <section aria-label="Fusion check" className="border-t pt-4">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <h3 className="flex items-center gap-2 font-medium">
          Fusion check: <ElementIcon element={main.element} /> <JobIcon job={main.job} /> {main.ability}
        </h3>
        <div className="grid gap-3 sm:grid-cols-[auto_auto] sm:justify-start">
          <Label className="grid gap-1.5">
            Max out at rarity
            <NativeSelect className="w-full" value={rarity} onChange={(e) => choose({ rarity: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].filter((n) => n >= main.rarity).map((n) => (
                  <NativeSelectOption key={n} value={n}>
                    {n}★{n === main.rarity ? ' (current)' : ''}
                  </NativeSelectOption>
              ))}
            </NativeSelect>
          </Label>
          <Label className="grid gap-1.5">
            Fodder type
            <NativeSelect className="w-full" value={result.source} onChange={(e) => choose({ source: e.target.value as FodderType })}>
              <NativeSelectOption value="summoned">Summoned</NativeSelectOption>
              <NativeSelectOption value="dropped">Dropped</NativeSelectOption>
              <NativeSelectOption value="shop">Shop (Scrolls)</NativeSelectOption>
            </NativeSelect>
          </Label>
        </div>
        <div className="flex flex-wrap gap-6">
          <Label><Switch checked={mobius} onCheckedChange={(mobius) => onToggle({ mobius, amulet })} />Mobius Day</Label>
          <Label><Switch checked={amulet} onCheckedChange={(amulet) => onToggle({ mobius, amulet })} />Mog Amulet</Label>
        </div>
        {(main.level >= result.target ? (
          <p className="text-lg font-medium">{main.name} is already at Lv{main.level}, the max for {rarity}★.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {main.name}: {main.rarity}★ Lv{main.level} → {rarity}★ Lv{result.target}.
              {rarity > main.rarity &&
                (result.pile.steps.find((s) => s.isMain)?.base.rarity === main.rarity
                  ? ` Augment to ${rarity}★ after Lv${MAX_LEVEL[main.kind][main.rarity - 1]}, as your fodder list shows.`
                  : ` Augment to ${rarity}★ first.`)}
            </p>
            <FusionTable title="Main card fusions" side={result.ideal.main} costs={result.ideal.cost} unit={result.ideal.start > 1 ? `Lv${result.ideal.start} scroll` : 'Lv1'} from={main.level} to={result.target} slots />
            {fodderLevel(result.ideal, main.level, result.target) > result.ideal.start && (
              <FusionTable title="Fodder fusions" side={result.ideal.fodder} costs={result.ideal.cost} unit={result.ideal.start > 1 ? `Lv${result.ideal.start} scroll` : 'Lv1'} from={result.ideal.start} to={fodderLevel(result.ideal, main.level, result.target)} />
            )}
            <p className="text-xs text-muted-foreground">
              The tables assume {rarity}★ {result.source} fodder. Rates come from the wiki and may differ in game.
              {main.source === 'summoned' && ' Summoned cards are assumed to have the same rates at any rarity.'}
            </p>
            <div aria-live="polite" className="grid gap-2 border-t pt-4">
              <h3 className="font-medium">Your fodder pile</h3>
              <p className="text-sm">
                {result.fodder.length
                  ? group(result.fodder, (c) => `${describe(c)} ${c.name}`)
                  : `No ${main.job} ${main.ability} fodder saved.`}
              </p>
              <p className="text-lg font-medium">
                {result.pile.status === 'yes' && `Ready: you can reach Lv${result.target}.`}
                {result.pile.status === 'no' && `Not ready: the best guaranteed level is Lv${result.pile.reached} of ${result.target}.`}
                {result.pile.status === 'unknown' && `Not sure: found a way to Lv${result.pile.reached} of ${result.target}, but there are too many combinations to check them all.`}
              </p>
              <ol className="list-decimal pl-5 text-sm">
                {repeats(result.pile.steps.map(stepText)).map(([text, n], i) => (
                  <li key={i}>{n > 1 && `${n} times: `}{text}</li>
                ))}
              </ol>
            </div>
          </>
        ))}
      </div>
    </section>
  )
}
