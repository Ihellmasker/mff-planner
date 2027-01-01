import { ELEMENT_TINT, ElementIcon, JobIcon } from './Element'
import { MAX_LEVEL } from './lib/solver'
import type { Status } from './lib/status'
import { NO_ABILITY, stars, unfusable, type OwnedCard } from './lib/types'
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
  const label = `${card.name}, ${card.ability}, ${card.element}, ${card.job}, ${card.rarity}${card.fast ? '+' : ''} star, level ${card.level}: ${state}`
  return (
    // The element and class sit over the border, so they can't be inside the button, which clips.
    <div className={`relative ${isMain ? '' : 'opacity-60 hover:opacity-100 focus-within:opacity-100'}`}>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={isMain && !unfusable(card) ? selected : undefined}
        onClick={onClick}
        className={`relative size-20 cursor-pointer overflow-hidden rounded-lg border-2 outline-none focus-visible:ring-3 focus-visible:ring-ring ${ELEMENT_TINT[element as keyof typeof ELEMENT_TINT] ?? ''} ${selected ? 'ring-3 ring-primary' : ''}`}
      >
        {card.image ? (
          <img src={`/images/${card.image}`} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="block px-1 pt-3 text-xs leading-tight break-words">{card.name}</span>
        )}
        {card.ability !== NO_ABILITY && (
          <span className={`${shadow} top-0.5 right-1 text-xs`}>{card.level}/{MAX_LEVEL[card.kind][card.rarity - 1]}</span>
        )}
        <span className={`${shadow} bottom-0.5 left-1 text-xs`}>★{card.rarity}{card.fast && '+'}</span>
        <span className="absolute top-5 right-1 flex gap-0.5">
          {isMain &&
            (status ? (
              status.map((s) => <StatusDot key={s.label} tone={s.tone} />)
            ) : (
              <span className="size-3 animate-pulse rounded-full border border-white" />
            ))}
        </span>
        {count !== undefined && <span className={`${shadow} top-4 right-1 text-sm`}>×{count}</span>}
      </button>
      <span aria-hidden="true" className="pointer-events-none">
        <ElementIcon element={card.element} className="absolute top-0 left-0 size-6" />
        <JobIcon job={card.job} className="absolute right-0 bottom-0 size-6" />
      </span>
    </div>
  )
}
