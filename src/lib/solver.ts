import rates from '../../data/fusion-rates.json'

export type Kind = 'attack' | 'support'
export type Source = 'summoned' | 'dropped'
/** `shop`: a Scroll, which is dropped but never counts as having the same name. */
export type Unit = { source: Source; rarity: number; level: number; shop?: boolean }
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
  if (name === 'dropped<dropped' && (base.rarity !== material.rarity || base.shop || material.shop)) name += '-other'
  const row = tables[kind][name]?.[base.level]
  if (!row) return 0
  // A higher level material is at least as good, so a gap falls back to the level below.
  return Math.max(0, ...Object.entries(row).map(([level, v]) => (Number(level) <= material.level ? v : 0)))
}

export const multiplier = ({ mobius, amulet }: Toggles) => (mobius ? 1.2 : 1) * (amulet ? 1.5 : 1)

const key = (u: Unit) => `${u.source}|${u.rarity}|${u.level}${u.shop ? '|shop' : ''}`
const unit = (k: string): Unit => {
  const [source, rarity, level, shop] = k.split('|')
  return { source: source as Source, rarity: Number(rarity), level: Number(level), ...(shop && { shop: true }) }
}

type Stock = Map<string, number>
const add = (stock: Stock, k: string, n: number) => {
  const next = (stock.get(k) ?? 0) + n
  if (next) stock.set(k, next)
  else stock.delete(k)
}

/** Every minimal set of up to 5 materials that guarantees a level up, cheapest first. */
function recipes(kind: Kind, base: Unit, stock: Stock, mult: number, tick: () => void): string[][] {
  const options = [...stock]
    .map(([k, count]) => ({ k, count, rate: chance(kind, base, unit(k)) * mult }))
    .filter((o) => o.rate > 0)
    .sort((a, b) => b.rate - a.rate)
  const found: { keys: string[]; cost: number }[] = []
  const pick = (from: number, keys: string[], total: number) => {
    tick()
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

/**
 * The highest level the fodder could possibly reach, so hopeless targets aren't searched.
 * shortcut: the card count check only runs when all fodder is one source.
 */
function affordable(kind: Kind, main: Unit, target: number, fodder: Stack[], toggles: Toggles): number {
  // Even 5 of the best material, fully levelled, must be able to make 100.
  for (let level = main.level; level < target; level++) {
    const best = Math.max(0, ...fodder.map((f) => chance(kind, { ...main, level }, { ...f, level: MAX_LEVEL[kind][f.rarity - 1] })))
    if (best * multiplier(toggles) * MAX_MATERIALS < 100 - 1e-9) target = level
  }
  if (new Set(fodder.map((f) => f.source)).size !== 1) return target
  // Rarity 5 with matching fodder is the most generous case, so this never undersells.
  const scrolls = fodder.every((f) => f.shop)
  const best = idealPlan(kind, main, { source: fodder[0].source, shop: scrolls }, 5, toggles)
  let left = fodder.reduce((sum, f) => sum + f.quantity * (best.cost[f.level] ?? Infinity), 0)
  let level = main.level
  for (; level < target; level++) {
    const method = best.main.methods[level]
    if (!method) break
    left -= method.reduce((sum, l) => sum + best.cost[l], 0)
    if (left < 0) break
  }
  return level
}

/** Can the fodder take the main card to `target` using only 100% fusions? */
export function solve(
  kind: Kind,
  main: Unit,
  target: number,
  fodder: Stack[],
  toggles: Toggles,
  budget = 1_000_000,
): Result {
  const mult = multiplier(toggles)
  const stock: Stock = new Map()
  for (const f of fodder) add(stock, key(f), f.quantity)

  const failed = new Set<string>()
  const path: Step[] = []
  let best: Step[] = []
  let reached = main.level
  let work = 0
  const GIVE_UP = Symbol()
  const goal = affordable(kind, main, target, fodder, toggles)

  const tick = () => {
    if (++work > budget) throw GIVE_UP
  }

  const search = (level: number): boolean => {
    if (level > reached) {
      reached = level
      best = [...path]
    }
    if (level >= goal) return true
    const state = `${level};${[...stock].map(([k, n]) => `${k}x${n}`).sort().join(',')}`
    if (failed.has(state)) return false

    // Fuse into the main card (null) or into one fodder card to level it up first.
    for (const baseKey of [null, ...stock.keys()]) {
      const base = baseKey ? unit(baseKey) : { ...main, level }
      if (baseKey && base.level >= MAX_LEVEL[kind][base.rarity - 1]) continue
      if (baseKey) add(stock, baseKey, -1)
      for (const used of recipes(kind, base, stock, mult, tick)) {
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
    status = search(main.level) && goal === target ? 'yes' : 'no'
  } catch (e) {
    if (e !== GIVE_UP) throw e
    status = 'unknown'
  }
  return { status, steps: best, reached }
}

/**
 * Cheapest guaranteed way to level a card, counted in Lv1 fodder cards, assuming all cards share a rarity.
 * `methods[n]` lists the fodder levels that take Lv n to n+1; `cost[n]` is the Lv1 cards inside one Lv n fodder.
 * Scrolls start at Lv2, so theirs are counted in Lv2 scrolls.
 */
type From = { source: Source; shop?: boolean }
export function idealPlan(kind: Kind, mainCard: From, fodderCard: From, rarity: number, toggles: Toggles) {
  const mult = multiplier(toggles)
  const top = MAX_LEVEL[kind][4]
  const fodderMax = MAX_LEVEL[kind][rarity - 1]
  const start = fodderCard.shop ? 2 : 1
  const cost: number[] = []
  cost[start] = 1
  const rateFor = ({ source, shop }: From) => (from: number, level: number) =>
    Math.min(100, chance(kind, { source, shop, rarity, level: from }, { ...fodderCard, rarity, level }) * mult)

  const cheapest = (from: number, rate: ReturnType<typeof rateFor>) => {
    let best: { levels: number[]; score: number[] } | undefined
    const pick = (min: number, levels: number[], total: number, sum: number) => {
      if (total >= 100 - 1e-9) {
        const score = [sum, levels.length, new Set(levels).size, total]
        const i = best ? score.findIndex((v, j) => v !== best!.score[j]) : 0
        if (!best || (i >= 0 && score[i] < best.score[i])) best = { levels: [...levels], score }
        return
      }
      if (levels.length === MAX_MATERIALS) return
      for (let level = min; level <= fodderMax; level++) {
        const r = rate(from, level)
        if (cost[level] === undefined || !r) continue
        levels.push(level)
        pick(level, levels, total + r, sum + cost[level])
        levels.pop()
      }
    }
    pick(1, [], 0, 0)
    return best
  }

  const fodder = { rate: rateFor(fodderCard), methods: [] as number[][] }
  // Costs of higher level fodder feed back into lower steps, so repeat until nothing gets cheaper.
  for (let changed = true; changed; ) {
    changed = false
    for (let from = 1; from < top; from++) {
      const best = cheapest(from, fodder.rate)
      if (!best) continue
      fodder.methods[from] = best.levels
      const next = cost[from] + best.score[0]
      if (cost[from] !== undefined && next < (cost[from + 1] ?? Infinity)) {
        cost[from + 1] = next
        changed = true
      }
    }
  }
  const main = { rate: rateFor(mainCard), methods: [] as number[][] }
  for (let from = 1; from < top; from++) {
    const best = cheapest(from, main.rate)
    if (best) main.methods[from] = best.levels
  }
  return { cost, start, main, fodder }
}

/**
 * `solve` up to the max of `rarity`, augmenting first. If that fails, try maxing the current rarity before
 * augmenting: dropped cards get better rates from fodder of their own rarity.
 */
export function solveTo(kind: Kind, main: Unit, rarity: number, fodder: Stack[], toggles: Toggles): Result {
  const target = MAX_LEVEL[kind][rarity - 1]
  const direct = solve(kind, { ...main, rarity }, target, fodder, toggles)
  const current = MAX_LEVEL[kind][main.rarity - 1]
  if (direct.status === 'yes' || rarity === main.rarity || main.level >= current) return direct

  const first = solve(kind, main, current, fodder, toggles)
  if (first.status !== 'yes') return direct
  // shortcut: only the first plan found for stage one is tried, search both stages together if it misses cases.
  const stock: Stock = new Map()
  for (const f of fodder) add(stock, key(f), f.quantity)
  for (const step of first.steps) {
    for (const used of step.materials) add(stock, key(used), -1)
    if (!step.isMain) {
      add(stock, key(step.base), -1)
      add(stock, key({ ...step.base, level: step.base.level + 1 }), 1)
    }
  }
  const left = [...stock].map(([k, quantity]) => ({ ...unit(k), quantity }))
  const second = solve(kind, { ...main, rarity, level: current }, target, left, toggles)
  return second.status === 'yes' ? { ...second, steps: [...first.steps, ...second.steps] } : direct
}
