import { ChevronRightIcon, LayoutGridIcon, ListIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { CardActions } from './CardActions'
import { CardFilters } from './CardFilters'
import { CardTile } from './CardTile'
import { ELEMENT_TINT, ElementIcon, JobIcon } from './Element'
import { byAbility, type AbilityGroup } from './lib/group'
import { MAX_LEVEL } from './lib/solver'
import type { Status } from './lib/status'
import { NO_ABILITY, stars, type OwnedCard } from './lib/types'
import { NO_FILTERS, viewGroups } from './lib/view'
import { TONES } from './tones'
import { useStatuses } from './useStatuses'

type Actions = {
  onEdit: (card: OwnedCard, stack?: OwnedCard[]) => void
  onCopy: (card: OwnedCard) => void
  onDelete: (cards: OwnedCard[]) => void
}

/** `stack` holds the identical fodder cards this row stands for. */
type RowProps = Actions & { card: OwnedCard; stack?: OwnedCard[]; selected?: boolean; status?: Status[] | 'checking' }

function Row({ card, stack, selected, status, onEdit, onCopy, onDelete }: RowProps) {
  const count = stack?.length
  const size = stack ? 'size-8' : 'size-10'
  const summary = (
    <>
      {card.image ? (
        <img src={`/images/${card.image}`} alt="" loading="lazy" className={`${size} rounded object-cover`} />
      ) : (
        <span className={`${size} block rounded bg-muted`} />
      )}
      <JobIcon job={card.job} />
      <span className="font-medium">
        {card.name} · {stars(card)}
        {card.ability !== NO_ABILITY && ` · ${card.level}/${MAX_LEVEL[card.kind][card.rarity - 1]}`}
        {count ? ` · ×${count}` : ''}
      </span>
      {status === 'checking' && <Badge className={TONES.short}>Checking…</Badge>}
      {Array.isArray(status) && (
        <span className="flex flex-wrap gap-1">
          {status.map(({ label, tone }) => (
            <Badge key={label} className={TONES[tone]}>{label}</Badge>
          ))}
        </span>
      )}
    </>
  )
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-lg border p-1.5 ${selected ? 'border-yellow-400 bg-yellow-400/15 ring-2 ring-yellow-400' : ''}`}>
      <button
        type="button"
        aria-pressed={selected}
        title="Open card"
        className="flex min-w-56 flex-1 cursor-pointer flex-wrap items-center gap-2 rounded text-left text-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => onEdit(card, stack)}
      >
        {summary}
      </button>
      <CardActions card={card} stack={stack} onEdit={onEdit} onCopy={onCopy} onDelete={onDelete} />
    </div>
  )
}

type GroupProps = Actions & { group: AbilityGroup; selectedId?: number; status: Map<number, Status[]> }

function Group({ group, selectedId, status, ...actions }: GroupProps) {
  const [open, setOpen] = useState(false)
  const fodder = group.stacks.reduce((sum, stack) => sum + stack.length, 0)
  return (
    <section className={`grid gap-1.5 rounded-xl border p-2 ${ELEMENT_TINT[group.element as keyof typeof ELEMENT_TINT] ?? ''}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <ElementIcon element={group.element} />
          <JobIcon job={group.job} />
          {group.ability}
        </h3>
        {fodder ? (
          <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            <ChevronRightIcon className={open ? 'rotate-90' : ''} />
            {fodder} fodder
          </Button>
        ) : (
          <span className="px-2.5 text-sm text-muted-foreground">0 fodder</span>
        )}
      </div>
      {group.mains.map((card) => (
        <Row key={card.id} card={card} selected={card.id === selectedId} status={status.get(card.id) ?? 'checking'} {...actions} />
      ))}
      {open && (
        <ul className="ml-4 grid gap-1.5 border-l pl-3 sm:ml-8">
          {group.stacks.map((stack) => (
            <li key={stack[0].id}>
              <Row card={stack[0]} stack={stack} selected={stack.some((c) => c.id === selectedId)} {...actions} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function CardList({ cards, ...props }: Actions & { cards: OwnedCard[]; selectedId?: number }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [icons, setIcons] = useState(() => localStorage.getItem('view') === 'icons')
  const [showFodder, setShowFodder] = useState(false)
  const showIcons = (on: boolean) => {
    localStorage.setItem('view', on ? 'icons' : 'list')
    setIcons(on)
  }
  const groups = useMemo(() => byAbility(cards), [cards])
  const { current, lastKnown, pending } = useStatuses(cards)
  if (!cards.length) return <p className="text-muted-foreground">No cards yet.</p>

  const total = cards.filter((c) => c.role === 'main').length
  // Until every card has been checked once, sorting by readiness would keep shuffling the list.
  const settled = lastKnown.size >= total
  const shown = viewGroups(groups, (c) => (settled ? lastKnown : current).get(c.id), filters)
  const count = shown.reduce((sum, group) => sum + group.mains.length, 0)

  return (
    <div className="grid gap-3">
      <CardFilters filters={filters} onChange={setFilters} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing {count} of {total} main cards{pending > 0 && ` · checking ${pending}…`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Label>
            <Switch checked={filters.hideFast} onCheckedChange={(hideFast) => setFilters({ ...filters, hideFast })} />
            Hide Fast Learners
          </Label>
          {icons && (
            <Label>
              <Switch checked={showFodder} onCheckedChange={setShowFodder} />
              Show fodder
            </Label>
          )}
          <div role="group" aria-label="View" className="flex gap-1">
            <Button variant={icons ? 'outline' : 'default'} size="sm" aria-pressed={!icons} onClick={() => showIcons(false)}>
              <ListIcon />
              List
            </Button>
            <Button variant={icons ? 'default' : 'outline'} size="sm" aria-pressed={icons} onClick={() => showIcons(true)}>
              <LayoutGridIcon />
              Icons
            </Button>
          </div>
        </div>
      </div>
      {icons ? (
        <div className="flex flex-wrap gap-1.5">
          {shown.flatMap((group) => [
            ...group.mains.map((card) => (
              <CardTile
                key={card.id}
                card={card}
                element={group.element}
                status={current.get(card.id)}
                selected={card.id === props.selectedId}
                onClick={() => props.onEdit(card)}
              />
            )),
            ...(showFodder ? group.stacks : []).map((stack) => (
              <CardTile
                key={stack[0].id}
                card={stack[0]}
                element={group.element}
                count={stack.length}
                selected={stack.some((c) => c.id === props.selectedId)}
                onClick={() => props.onEdit(stack[0], stack)}
              />
            )),
          ])}
        </div>
      ) : (
        shown.map((group) => <Group key={`${group.ability.toLowerCase()}|${group.job}|${group.element}`} group={group} status={current} {...props} />)
      )}
      {!shown.length && <p className="text-muted-foreground">Nothing matches these filters.</p>}
    </div>
  )
}
