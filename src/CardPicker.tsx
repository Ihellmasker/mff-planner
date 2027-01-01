import { Autocomplete } from '@base-ui/react/autocomplete'
import { useEffect, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { ElementIcon, JobIcon } from './Element'
import { api } from './lib/api'
import { searchCatalog } from './lib/search'
import { sourceName, stars, type CatalogCard } from './lib/types'

const LIMIT = 50
let loaded: Promise<CatalogCard[]> | undefined
const loadCatalog = () =>
  (loaded ??= api<CatalogCard[]>('GET', '/api/catalog').catch((e) => {
    loaded = undefined // try again next time
    throw e
  }))

export function CardSummary({ card }: { card: CatalogCard }) {
  return (
    <span className="flex items-center gap-2">
      <img src={`/images/${card.image}`} alt="" loading="lazy" className="size-10 shrink-0 rounded object-cover" />
      <span>
        <span className="block font-medium">
          {card.name} · {stars(card)}
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <ElementIcon element={card.element} className="size-4" />
          <JobIcon job={card.job} className="size-4" />
          {card.ability} · {card.job} · <span className="capitalize">{sourceName(card)}</span>
        </span>
      </span>
    </span>
  )
}

type Props = { picked?: CatalogCard; onPick: (card?: CatalogCard) => void }

/** Search the card database by card or ability name. */
export function CardPicker({ picked, onPick }: Props) {
  const [query, setQuery] = useState(picked?.name ?? '')
  const [catalog, setCatalog] = useState<CatalogCard[]>([])
  const [error, setError] = useState('')
  useEffect(() => void loadCatalog().then(setCatalog, (e: Error) => setError(e.message)), [])
  const found = useMemo(() => searchCatalog(catalog, query, LIMIT + 1), [catalog, query])

  return (
    <Autocomplete.Root
      items={found.slice(0, LIMIT)}
      filter={null}
      value={query}
      onValueChange={(value, { reason }) => {
        setQuery(value)
        // Typing again drops the earlier choice, so the form never saves a card it doesn't show.
        if (reason !== 'item-press') onPick(undefined)
      }}
      openOnInputClick
      itemToStringValue={(c: CatalogCard) => c.name}
    >
      <Autocomplete.Input required placeholder="Card or ability name" render={<Input />} />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="z-50">
          <Autocomplete.Popup className="max-h-80 w-(--anchor-width) overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md">
            <Autocomplete.List>
              {(c: CatalogCard) => (
                <Autocomplete.Item
                  key={c.id}
                  value={c}
                  onClick={() => onPick(c)}
                  className="cursor-pointer rounded-md px-2 py-1.5 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <CardSummary card={c} />
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
            {!found.length && <p className="px-2 py-1.5">{error || (catalog.length ? 'No cards match.' : 'Loading…')}</p>}
            {found.length > LIMIT && <p className="px-2 py-1.5 text-muted-foreground">First {LIMIT} shown. Keep typing.</p>}
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
