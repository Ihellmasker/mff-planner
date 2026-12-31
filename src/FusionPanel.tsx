import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { MAX_LEVEL, solve, type Step, type Unit } from './lib/solver'
import type { OwnedCard } from './lib/types'

const describe = (u: Unit) => `${u.rarity}★ ${u.source} Lv${u.level}`

function materials(step: Step) {
  const counts = new Map<string, number>()
  for (const m of step.materials) counts.set(describe(m), (counts.get(describe(m)) ?? 0) + 1)
  return [...counts].map(([name, n]) => `${n} × ${name}`).join(' + ')
}

export function FusionPanel({ cards }: { cards: OwnedCard[] }) {
  const [mainId, setMainId] = useState(0)
  const [mobius, setMobius] = useState(false)
  const [amulet, setAmulet] = useState(false)
  const mains = cards.filter((c) => c.role === 'main')
  const main = mains.find((c) => c.id === mainId)

  const plan = useMemo(() => {
    if (!main) return null
    const same = (s: string) => s.trim().toLowerCase()
    const fodder = cards.filter((c) => c.role === 'fodder' && c.kind === main.kind && same(c.ability) === same(main.ability))
    const rarity = Math.min(main.rarity + 1, 5)
    const target = MAX_LEVEL[main.kind][rarity - 1]
    const base = { source: main.source, rarity, level: main.level }
    return {
      rarity,
      target,
      count: fodder.reduce((n, c) => n + c.quantity, 0),
      ...solve(main.kind, base, target, fodder, { mobius, amulet }),
    }
  }, [cards, main, mobius, amulet])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fusion check</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Label className="grid gap-1.5">
          Main card
          <NativeSelect className="w-full" value={mainId} onChange={(e) => setMainId(Number(e.target.value))}>
            <NativeSelectOption value={0}>Choose…</NativeSelectOption>
            {mains.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>
                {c.name} ({c.rarity}★ {c.ability} Lv{c.level})
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>
        <div className="flex flex-wrap gap-6">
          <Label><Switch checked={mobius} onCheckedChange={setMobius} />Mobius Day</Label>
          <Label><Switch checked={amulet} onCheckedChange={setAmulet} />Mog Amulet</Label>
        </div>
        {main && plan && (
          <div aria-live="polite" className="grid gap-2">
            <p className="text-lg font-medium">
              {plan.status === 'yes' && (main.level >= plan.target ? 'Already at max.' : `Yes: you can reach Lv${plan.target}.`)}
              {plan.status === 'no' && `No: the best guaranteed level is Lv${plan.reached} of ${plan.target}.`}
              {plan.status === 'unknown' && `Not sure: found a way to Lv${plan.reached} of ${plan.target}, but there are too many combinations to check them all.`}
            </p>
            <p className="text-sm text-muted-foreground">
              {main.rarity < 5 ? `Augment to ${plan.rarity}★ first. ` : ''}
              {plan.count} fodder card(s) with {main.ability}. Only 100% fusions are used.
            </p>
            <ol className="list-decimal pl-5 text-sm">
              {plan.steps.map((step, i) => (
                <li key={i}>
                  {step.isMain
                    ? `Main Lv${step.base.level} → ${step.base.level + 1}`
                    : `Level up fodder ${describe(step.base)} → Lv${step.base.level + 1}`}
                  : use {materials(step)}
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted-foreground">
              Rates come from the wiki and may differ in game. Summoned cards are assumed to have the same rates at any
              rarity. Combinations with no wiki data are not used.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
