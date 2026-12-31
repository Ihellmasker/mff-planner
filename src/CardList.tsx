import { ChevronRightIcon, CopyIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useMemo, useState, type ComponentProps } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CardFilters } from './CardFilters'
import { ELEMENT_TINT, ElementIcon } from './Element'
import { byAbility, type AbilityGroup } from './lib/group'
import { MAX_LEVEL } from './lib/solver'
import type { Status } from './lib/status'
import type { OwnedCard } from './lib/types'
import { NO_FILTERS, viewGroups } from './lib/view'
import { useStatuses } from './useStatuses'

type Actions = {
  onSelect: (card: OwnedCard) => void
  onEdit: (card: OwnedCard) => void
  onCopy: (card: OwnedCard) => void
  onDelete: (cards: OwnedCard[]) => void
}

const TONES: Record<Status['tone'], string> = {
  maxed: 'bg-emerald-700 text-white',
  ready: 'bg-sky-700 text-white',
  mobius: 'bg-violet-700 text-white',
  short: 'bg-muted text-muted-foreground',
  unknown: 'bg-amber-600 text-black',
}

/** The label is read out by screen readers and shown on hover. */
function IconButton({ label, variant = 'outline', ...props }: ComponentProps<typeof Button> & { label: string }) {
  return <Button variant={variant} size="icon-sm" aria-label={label} title={label} {...props} />
}

/** `stack` holds the identical fodder cards this row stands for. */
type RowProps = Actions & { card: OwnedCard; stack?: OwnedCard[]; selected?: boolean; status?: Status[] | 'checking' }

function Row({ card, stack, selected, status, onSelect, onEdit, onCopy, onDelete }: RowProps) {
  const count = stack?.length
  const size = stack ? 'size-8' : 'size-10'
  const one = count && count > 1 ? ' one' : ''
  const summary = (
    <>
      {card.image ? (
        <img src={`/images/${card.image}`} alt="" loading="lazy" className={`${size} rounded object-cover`} />
      ) : (
        <span className={`${size} block rounded bg-muted`} />
      )}
      <span className="font-medium">
        {card.name} · {card.rarity}★ · {card.level}/{MAX_LEVEL[card.kind][card.rarity - 1]}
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
  const layout = 'flex min-w-56 flex-1 flex-wrap items-center gap-2 text-sm text-left'
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-lg border p-1.5 ${selected ? 'border-primary bg-muted/50' : ''}`}>
      {card.role === 'main' ? (
        <button
          type="button"
          aria-pressed={selected}
          title="Show fusion check"
          className={`${layout} cursor-pointer rounded outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring`}
          onClick={() => onSelect(card)}
        >
          {summary}
        </button>
      ) : (
        <div className={layout}>{summary}</div>
      )}
      <div className="flex gap-1">
        <IconButton label={`Edit${one}`} onClick={() => onEdit(card)}>
          <PencilIcon />
        </IconButton>
        <IconButton label="Copy" onClick={() => onCopy(card)}>
          <CopyIcon />
        </IconButton>
        <IconButton label={`Delete${one}`} variant="destructive" onClick={() => onDelete([card])}>
          <Trash2Icon />
        </IconButton>
        {stack && stack.length > 1 && (
          // Keeps a word, so it can't be mistaken for deleting one.
          <Button variant="destructive" size="sm" aria-label="Delete all" title="Delete all" onClick={() => onDelete(stack)}>
            <Trash2Icon />
            All
          </Button>
        )}
      </div>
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
              <Row card={stack[0]} stack={stack} {...actions} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function CardList({ cards, ...props }: Actions & { cards: OwnedCard[]; selectedId?: number }) {
  const [filters, setFilters] = useState(NO_FILTERS)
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
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {count} of {total} main cards{pending > 0 && ` · checking ${pending}…`}
      </p>
      {shown.map((group) => (
        <Group key={group.ability.toLowerCase()} group={group} status={current} {...props} />
      ))}
      {!shown.length && <p className="text-muted-foreground">Nothing matches these filters.</p>}
    </div>
  )
}
