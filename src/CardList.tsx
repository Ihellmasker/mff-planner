import { CopyIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useMemo, type ComponentProps } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ELEMENT_TINT, ElementIcon } from './Element'
import { byAbility } from './lib/group'
import { MAX_LEVEL } from './lib/solver'
import { statuses, type Status } from './lib/status'
import type { OwnedCard } from './lib/types'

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
type RowProps = Actions & { card: OwnedCard; stack?: OwnedCard[]; selected?: boolean; status?: Status[] }

function Row({ card, stack, selected, status, onSelect, onEdit, onCopy, onDelete }: RowProps) {
  const count = stack?.length
  const size = stack ? 'size-10' : 'size-16'
  const one = count && count > 1 ? ' one' : ''
  const summary = (
    <>
      {card.image ? (
        <img src={`/images/${card.image}`} alt="" className={`${size} rounded object-cover`} />
      ) : (
        <span className={`${size} block rounded bg-muted`} />
      )}
      <span className="font-medium">
        {card.name} · {card.rarity}★ · {card.level}/{MAX_LEVEL[card.kind][card.rarity - 1]}
        {count ? ` · ×${count}` : ''}
      </span>
      {status && (
        <span className="flex flex-wrap gap-1">
          {status.map(({ label, tone }) => (
            <Badge key={label} className={TONES[tone]}>{label}</Badge>
          ))}
        </span>
      )}
    </>
  )
  const layout = 'flex min-w-56 flex-1 flex-wrap items-center gap-3 text-left'
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-lg border p-2 ${selected ? 'border-primary bg-muted/50' : ''}`}>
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

export function CardList({ cards, selectedId, ...actions }: Actions & { cards: OwnedCard[]; selectedId?: number }) {
  // Checking the fodder is a search, so only redo it when the cards change.
  const status = useMemo(
    () => new Map(cards.filter((c) => c.role === 'main').map((c) => [c.id, statuses(c, cards)])),
    [cards],
  )
  if (!cards.length) return <p className="text-muted-foreground">No cards yet.</p>
  return (
    <div className="grid gap-6">
      {byAbility(cards).map((group) => (
        <section
          key={group.ability}
          className={`grid gap-2 rounded-xl border p-3 ${ELEMENT_TINT[group.element as keyof typeof ELEMENT_TINT] ?? ''}`}
        >
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <ElementIcon element={group.element} />
            {group.ability}
          </h3>
          {group.mains.map((card) => (
            <Row key={card.id} card={card} selected={card.id === selectedId} status={status.get(card.id)} {...actions} />
          ))}
          {group.stacks.length > 0 && (
            <ul className="ml-4 grid gap-2 border-l pl-3 sm:ml-8">
              {group.stacks.map((stack) => (
                <li key={stack[0].id}>
                  <Row card={stack[0]} stack={stack} {...actions} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
