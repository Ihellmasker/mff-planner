import { ELEMENT_TINT, ElementIcon } from './Element'
import { MAX_LEVEL } from './lib/solver'
import type { Status } from './lib/status'
import { stars, type OwnedCard } from './lib/types'
import { StatusDot } from './tones'

type Props = {
  card: OwnedCard
  element: string
  /** How many identical fodder cards this tile stands for. */
  count?: number
  status?: Status[]
  selected?: boolean
  onClick: () => void
}

const shadow = 'absolute font-bold text-white [text-shadow:0_0_3px_black,0_1px_2px_black]'

/** A card as the game draws it: art, element, level and rarity. Status is shown as coloured dots. */
export function CardTile({ card, element, count, status, selected, onClick }: Props) {
  const isMain = card.role === 'main'
  const state = !isMain ? `fodder${count ? `, ${count} of them` : ''}` : (status?.map((s) => s.label).join(', ') ?? 'Checking')
  const label = `${card.name}, ${card.ability}, ${card.rarity}${card.fast ? '+' : ''} star, level ${card.level}: ${state}`
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={isMain && !card.fast ? selected : undefined}
      onClick={onClick}
      className={`relative size-20 cursor-pointer overflow-hidden rounded-lg border-2 outline-none focus-visible:ring-3 focus-visible:ring-ring ${ELEMENT_TINT[element as keyof typeof ELEMENT_TINT] ?? ''} ${selected ? 'ring-3 ring-primary' : ''}`}
    >
      {card.image ? (
        <img src={`/images/${card.image}`} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <span className="block px-1 pt-3 text-xs leading-tight break-words">{card.name}</span>
      )}
      <ElementIcon element={card.element} className="absolute top-0.5 left-0.5 size-5" />
      <span className={`${shadow} top-0.5 right-1 text-xs`}>{card.level}/{MAX_LEVEL[card.kind][card.rarity - 1]}</span>
      <span className={`${shadow} bottom-0.5 left-1 text-xs`}>★{card.rarity}{card.fast && '+'}</span>
      <span className="absolute right-1 bottom-1 flex gap-0.5">
        {isMain &&
          (status ? (
            status.map((s) => <StatusDot key={s.label} tone={s.tone} />)
          ) : (
            <span className="size-3 animate-pulse rounded-full border border-white" />
          ))}
      </span>
      {count !== undefined && <span className={`${shadow} right-1 bottom-0.5 text-sm`}>×{count}</span>}
    </button>
  )
}
