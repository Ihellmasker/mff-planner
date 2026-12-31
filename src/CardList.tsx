import { Button } from '@/components/ui/button'
import { ElementIcon } from './Element'
import { byAbility } from './lib/group'
import { MAX_LEVEL } from './lib/solver'
import type { OwnedCard } from './lib/types'

type Actions = { onEdit: (card: OwnedCard) => void; onCopy: (card: OwnedCard) => void; onDelete: (card: OwnedCard) => void }

function Row({ card, count, small, onEdit, onCopy, onDelete }: Actions & { card: OwnedCard; count?: number; small?: boolean }) {
  const size = small ? 'size-10' : 'size-16'
  const one = count && count > 1 ? ' one' : ''
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border p-2">
      {card.image ? (
        <img src={`/images/${card.image}`} alt="" className={`${size} rounded object-cover`} />
      ) : (
        <div className={`${size} rounded bg-muted`} />
      )}
      <div className="min-w-40 flex-1">
        <p className="font-medium">
          {card.name} · {card.rarity}★ · {card.level}/{MAX_LEVEL[card.kind][card.rarity - 1]}
          {count ? ` · ×${count}` : ''}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <ElementIcon element={card.element} className="size-4" />
          {card.kind}, {card.source}
        </p>
      </div>
      <div className="flex gap-1">
        <Button variant="outline" size="sm" onClick={() => onEdit(card)}>Edit{one}</Button>
        <Button variant="outline" size="sm" onClick={() => onCopy(card)}>Copy</Button>
        <Button variant="destructive" size="sm" onClick={() => onDelete(card)}>Delete{one}</Button>
      </div>
    </div>
  )
}

export function CardList({ cards, ...actions }: Actions & { cards: OwnedCard[] }) {
  if (!cards.length) return <p className="text-muted-foreground">No cards yet.</p>
  return (
    <div className="grid gap-6">
      {byAbility(cards).map((group) => (
        <section key={group.ability} className="grid gap-2">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <ElementIcon element={group.element} />
            {group.ability}
          </h3>
          {group.mains.map((card) => <Row key={card.id} card={card} {...actions} />)}
          {group.stacks.length > 0 && (
            <ul className="ml-4 grid gap-2 border-l pl-3 sm:ml-8">
              {group.stacks.map((stack) => (
                <li key={stack[0].id}>
                  <Row card={stack[0]} count={stack.length} small {...actions} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
