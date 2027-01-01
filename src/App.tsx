import { useCallback, useEffect, useState } from 'react'
import { PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CardActions } from './CardActions'
import { CardForm } from './CardForm'
import { CardList } from './CardList'
import { FusionPanel } from './FusionPanel'
import { SidePanel } from './SidePanel'
import { api } from './lib/api'
import { unfusable, type OwnedCard } from './lib/types'

export default function App() {
  const [cards, setCards] = useState<OwnedCard[]>([])
  // The add/edit panel, when open. `n` gives each opening a fresh form.
  const [form, setForm] = useState<{ card?: OwnedCard; stack?: OwnedCard[]; copy?: boolean; n: number; added?: string; times?: number }>()
  const [selectedId, setSelectedId] = useState<number>()
  const [error, setError] = useState('')

  const load = useCallback(
    () => api<OwnedCard[]>('GET', '/api/cards').then(setCards, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => void load(), [load])

  const open = (next: { card?: OwnedCard; stack?: OwnedCard[]; copy?: boolean; added?: string } = {}) =>
    setForm((old) => ({ ...next, n: (old?.n ?? 0) + 1 }))
  const edit = (card: OwnedCard, stack?: OwnedCard[]) => open({ card, stack })
  const copy = (card: OwnedCard) => open({ card, copy: true })

  // Only one panel shows at a time.
  const select = (card: OwnedCard) => {
    setForm(undefined)
    setSelectedId(card.id)
  }

  /** Takes one card, or a whole stack of identical ones. */
  async function remove(doomed: OwnedCard[]) {
    const [{ name, level }] = doomed
    const what = doomed.length > 1 ? `all ${doomed.length}` : 'one'
    if (!confirm(`Delete ${what} ${name} (Lv${level})?`)) return
    try {
      for (const card of doomed) await api('DELETE', `/api/cards/${card.id}`)
    } catch (e) {
      setError((e as Error).message)
    }
    if (doomed.some((card) => card.id === form?.card?.id)) setForm(undefined)
    await load()
  }

  const selected = cards.find((c) => c.id === selectedId && c.role === 'main' && !unfusable(c))

  return (
    <div className="flex items-start">
      <main className="mx-auto grid max-w-6xl min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">MFF Planner</h1>
          <Button onClick={() => open()}>
            <PlusIcon />
            Add card
          </Button>
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Card>
          <CardHeader>
            <CardTitle>My cards ({cards.length})</CardTitle>
            <p className="text-sm text-muted-foreground">Click a main card to check its fusions.</p>
          </CardHeader>
          <CardContent>
            <CardList cards={cards} selectedId={form ? undefined : selectedId} onSelect={select} onEdit={edit} onCopy={copy} onDelete={(c) => void remove(c)} />
          </CardContent>
        </Card>
      </main>
      {/* Stays mounted while the form is open, so its toggles are kept. */}
      <FusionPanel
        cards={cards}
        main={form ? undefined : selected}
        actions={selected && <CardActions card={selected} onEdit={edit} onCopy={copy} onDelete={(c) => void remove(c)} />}
        onClose={() => setSelectedId(undefined)}
      />
      {form && (
        <SidePanel
          label={form.card && !form.copy ? 'Edit card' : 'Add card'}
          title={form.card && !form.copy ? `Edit ${form.card.name}` : 'Add card'}
          focusKey={form.n}
          onClose={() => setForm(undefined)}
        >
          {/* The icon view has no buttons on its tiles, so fodder is copied and deleted from here. */}
          {form.card?.role === 'fodder' && !form.copy && (
            <div className="mb-3">
              <CardActions card={form.card} stack={form.stack} onCopy={copy} onDelete={(c) => void remove(c)} />
            </div>
          )}
          {form.added && <p role="status" className="mb-3 text-sm text-muted-foreground">Added {form.added}{(form.times ?? 1) > 1 && `, ${form.times} times`}.</p>}
          <CardForm
            key={form.n}
            card={form.card}
            copy={form.copy}
            onSaved={(name, keep) => {
              // Adding stays open for the next card; editing and copying are done.
              // "Add more" also keeps what was entered, so the form isn't renewed.
              if (keep) setForm((old) => old && { ...old, added: name, times: old.added === name ? (old.times ?? 1) + 1 : 1 })
              else if (form.card) setForm(undefined)
              else open({ added: name })
              void load()
            }}
            onCancel={() => setForm(undefined)}
          />
        </SidePanel>
      )}
    </div>
  )
}
