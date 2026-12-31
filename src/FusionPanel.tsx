import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { AbilityInput } from './AbilityInput'
import { ElementIcon } from './Element'
import { idealPlan, MAX_LEVEL, solve, type Source, type Step, type Unit } from './lib/solver'
import type { OwnedCard } from './lib/types'

const describe = (u: Unit) => `${u.rarity}★ ${u.source} Lv${u.level}`
const optionName = (c: OwnedCard) => `${c.ability} (${c.name})`

/** "2 × Lv1 + 1 × Lv2" from a list with repeats. */
function group<T>(items: T[], name: (item: T) => string) {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(name(item), (counts.get(name(item)) ?? 0) + 1)
  return [...counts].map(([label, n]) => `${n} × ${label}`).join(' + ')
}

const stepText = (step: Step) =>
  `${step.isMain ? `Main Lv${step.base.level}` : `Level up fodder ${describe(step.base)}`} → Lv${step.base.level + 1}: use ${group(step.materials, describe)}`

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

type TableProps = { title: string; side: Side; costs: number[]; from: number; to: number; slots?: boolean }

function FusionTable({ title, side, costs, from, to, slots }: TableProps) {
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
        <td className="py-2 pr-4">{cost === undefined ? '—' : `${cost} × Lv1`}</td>
        <td className="py-2 pr-4">{total === undefined ? '—' : `${total} × Lv1`}</td>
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
            <th className="py-2 pr-4">Cumulative cost</th>
            {slots && <th className="py-2">Cumulative bank slots</th>}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  )
}

/** Highest fodder level the main card's steps need, directly or to make other fodder. */
function fodderLevel(ideal: Ideal, from: number, to: number) {
  let highest = Math.max(1, ...ideal.main.methods.slice(from, to).flatMap((m) => m ?? []))
  for (let level = 1; level < highest; level++) highest = Math.max(highest, ...(ideal.fodder.methods[level] ?? []))
  return highest
}

export function FusionPanel({ cards }: { cards: OwnedCard[] }) {
  const [search, setSearch] = useState('')
  const [chosenRarity, setRarity] = useState(0)
  const [chosenSource, setSource] = useState<Source>()
  const [mobius, setMobius] = useState(false)
  const [amulet, setAmulet] = useState(false)
  const mains = cards.filter((c) => c.role === 'main').sort((a, b) => optionName(a).localeCompare(optionName(b)))
  const wanted = search.trim().toLowerCase()
  const main =
    mains.find((c) => optionName(c).toLowerCase() === wanted) ?? mains.find((c) => c.ability.toLowerCase() === wanted)
  const rarity = main ? Math.max(chosenRarity, main.rarity) : 0

  const result = useMemo(() => {
    if (!main) return null
    const toggles = { mobius, amulet }
    const target = MAX_LEVEL[main.kind][rarity - 1]
    const fodder = cards.filter(
      (c) => c.role === 'fodder' && c.kind === main.kind && c.ability.toLowerCase() === main.ability.toLowerCase(),
    )
    // Default to the type you own when it is all one type, otherwise the main card's.
    const owned = new Set(fodder.map((c) => c.source))
    const source = chosenSource ?? (owned.size === 1 ? [...owned][0] : main.source)
    const ideal = idealPlan(main.kind, main.source, source, rarity, toggles)
    const stock = fodder.map((c) => ({ ...c, quantity: 1 }))
    const pile = solve(main.kind, { source: main.source, rarity, level: main.level }, target, stock, toggles)
    return { target, fodder, source, ideal, pile }
  }, [cards, main, rarity, chosenSource, mobius, amulet])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fusion check</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <Label className="grid gap-1.5">
            Ability
            <AbilityInput
              placeholder="Type or pick an ability"
              options={mains.map((c) => ({ label: optionName(c), element: c.element }))}
              value={search}
              onChange={(value) => {
                setSearch(value)
                setRarity(0)
                setSource(undefined)
              }}
            />
          </Label>
          <Label className="grid gap-1.5">
            Max out at rarity
            <NativeSelect className="w-full" disabled={!main} value={rarity} onChange={(e) => setRarity(Number(e.target.value))}>
              {!main && <NativeSelectOption value={0}>—</NativeSelectOption>}
              {main &&
                [1, 2, 3, 4, 5].filter((n) => n >= main.rarity).map((n) => (
                  <NativeSelectOption key={n} value={n}>
                    {n}★{n === main.rarity ? ' (current)' : ''}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </Label>
          <Label className="grid gap-1.5">
            Fodder type
            <NativeSelect className="w-full" disabled={!main} value={result?.source ?? ''} onChange={(e) => setSource(e.target.value as Source)}>
              {!main && <NativeSelectOption value="">—</NativeSelectOption>}
              <NativeSelectOption value="summoned">Summoned</NativeSelectOption>
              <NativeSelectOption value="dropped">Dropped</NativeSelectOption>
            </NativeSelect>
          </Label>
        </div>
        <div className="flex flex-wrap gap-6">
          <Label><Switch checked={mobius} onCheckedChange={setMobius} />Mobius Day</Label>
          <Label><Switch checked={amulet} onCheckedChange={setAmulet} />Mog Amulet</Label>
        </div>
        {!mains.length && <p className="text-sm text-muted-foreground">Add a card with the role Main to use this.</p>}
        {main && result && (main.level >= result.target ? (
          <p className="text-lg font-medium">{main.name} is already at Lv{main.level}, the max for {rarity}★.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              <ElementIcon element={main.element} className="mr-1.5 size-4 align-text-bottom" />
              {main.name}: {main.rarity}★ Lv{main.level} → {rarity}★ Lv{result.target}.
              {rarity > main.rarity && ` Augment to ${rarity}★ first.`}
            </p>
            <FusionTable title="Main card fusions" side={result.ideal.main} costs={result.ideal.cost} from={main.level} to={result.target} slots />
            {fodderLevel(result.ideal, main.level, result.target) > 1 && (
              <FusionTable title="Fodder fusions" side={result.ideal.fodder} costs={result.ideal.cost} from={1} to={fodderLevel(result.ideal, main.level, result.target)} />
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
                  : `No ${main.ability} fodder saved.`}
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
      </CardContent>
    </Card>
  )
}
