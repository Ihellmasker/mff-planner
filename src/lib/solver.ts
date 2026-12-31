import rates from '../../data/fusion-rates.json'

export type Kind = 'attack' | 'support'
export type Source = 'summoned' | 'dropped'
export type Unit = { source: Source; rarity: number; level: number }
export type Stack = Unit & { quantity: number }
export type Toggles = { mobius: boolean; amulet: boolean }
export type Step = { isMain: boolean; base: Unit; materials: Unit[] }
export type Result = {
  status: 'yes' | 'no' | 'unknown' // unknown: search gave up
  steps: Step[] // leads to `reached`
  reached: number
}

export const MAX_LEVEL: Record<Kind, number[]> = { attack: [2, 4, 6, 8, 10], support: [2, 3, 4, 5, 6] }
export const MAX_MATERIALS = 5

type Table = Record<string, Record<string, number>>
const tables = rates as unknown as Record<Kind, Record<string, Table>>

/** Normal-day chance in % that one material raises the base by a level. 0 when the wiki has no data. */
export function chance(kind: Kind, base: Unit, material: Unit): number {
  let name = `${base.source}<${material.source}`
  // Only dropped cards have documented rarity rules.
  if (name === 'dropped<dropped' && base.rarity !== material.rarity) name += '-other'
  const row = tables[kind][name]?.[base.level]
  if (!row) return 0
  // A higher level material is at least as good, so a gap falls back to the level below.
  return Math.max(0, ...Object.entries(row).map(([level, v]) => (Number(level) <= material.level ? v : 0)))
}

export const multiplier = ({ mobius, amulet }: Toggles) => (mobius ? 1.2 : 1) * (amulet ? 1.5 : 1)

const key = (u: Unit) => `${u.source}|${u.rarity}|${u.level}`
const unit = (k: string): Unit => {
  const [source, rarity, level] = k.split('|')
  return { source: source as Source, rarity: Number(rarity), level: Number(level) }
}

type Stock = Map<string, number>
const add = (stock: Stock, k: string, n: number) => {
  const next = (stock.get(k) ?? 0) + n
  if (next) stock.set(k, next)
  else stock.delete(k)
}

/** Every minimal set of up to 5 materials that guarantees a level up, cheapest first. */
function recipes(kind: Kind, base: Unit, stock: Stock, mult: number): string[][] {
  const options = [...stock]
    .map(([k, count]) => ({ k, count, rate: chance(kind, base, unit(k)) * mult }))
    .filter((o) => o.rate > 0)
    .sort((a, b) => b.rate - a.rate)
  const found: { keys: string[]; cost: number }[] = []
  const pick = (from: number, keys: string[], total: number) => {
    // Highest rates go in first, so dropping any one material would fall short of 100.
    if (total >= 100 - 1e-9) {
      found.push({ keys: [...keys], cost: keys.reduce((sum, k) => sum + unit(k).level ** 2, 0) })
      return
    }
    if (keys.length === MAX_MATERIALS) return
    for (let i = from; i < options.length; i++) {
      const o = options[i]
      if (keys.filter((k) => k === o.k).length === o.count) continue
      keys.push(o.k)
      pick(i, keys, total + o.rate)
      keys.pop()
    }
  }
  pick(0, [], 0)
  return found.sort((a, b) => a.cost - b.cost || a.keys.length - b.keys.length).map((f) => f.keys)
}

/** Can the fodder take the main card to `target` using only 100% fusions? */
export function solve(
  kind: Kind,
  main: Unit,
  target: number,
  fodder: Stack[],
  toggles: Toggles,
  budget = 100_000,
): Result {
  const mult = multiplier(toggles)
  const stock: Stock = new Map()
  for (const f of fodder) add(stock, key(f), f.quantity)

  const failed = new Set<string>()
  const path: Step[] = []
  let best: Step[] = []
  let reached = main.level
  let nodes = 0
  const GIVE_UP = Symbol()

  const search = (level: number): boolean => {
    if (level > reached) {
      reached = level
      best = [...path]
    }
    if (level >= target) return true
    const state = `${level};${[...stock].map(([k, n]) => `${k}x${n}`).sort().join(',')}`
    if (failed.has(state)) return false
    if (++nodes > budget) throw GIVE_UP

    // Fuse into the main card (null) or into one fodder card to level it up first.
    for (const baseKey of [null, ...stock.keys()]) {
      const base = baseKey ? unit(baseKey) : { ...main, level }
      if (baseKey && base.level >= MAX_LEVEL[kind][base.rarity - 1]) continue
      if (baseKey) add(stock, baseKey, -1)
      for (const used of recipes(kind, base, stock, mult)) {
        for (const k of used) add(stock, k, -1)
        const raised = baseKey && key({ ...base, level: base.level + 1 })
        if (raised) add(stock, raised, 1)
        path.push({ isMain: !baseKey, base, materials: used.map(unit) })
        const ok = search(baseKey ? level : level + 1)
        path.pop()
        if (raised) add(stock, raised, -1)
        for (const k of used) add(stock, k, 1)
        if (ok) {
          if (baseKey) add(stock, baseKey, 1)
          return true
        }
      }
      if (baseKey) add(stock, baseKey, 1)
    }
    failed.add(state)
    return false
  }

  let status: Result['status']
  try {
    status = search(main.level) ? 'yes' : 'no'
  } catch (e) {
    if (e !== GIVE_UP) throw e
    status = 'unknown'
  }
  return { status, steps: best, reached }
}
