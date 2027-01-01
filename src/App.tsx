import { useCallback, useEffect, useState } from 'react'
import { PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CardActions } from './CardActions'
import { CardForm } from './CardForm'
import { CardList } from './CardList'
import { ElementIcon } from './Element'
import { FusionCheck, type Toggles } from './FusionPanel'
import { SidePanel } from './SidePanel'
import { api } from './lib/api'
import { unfusable, type OwnedCard } from './lib/types'

export default function App() {
  const [cards, setCards] = useState<OwnedCard[]>([])
  // The card panel, when open. `n` gives each opening a fresh form.
  const [form, setForm] = useState<{ card?: OwnedCard; copy?: boolean; n: number; added?: string; times?: number; saved?: boolean }>()
  const [toggles, setToggles] = useState<Toggles>({ mobius: false, amulet: false })
  const [error, setError] = useState('')

  const load = useCallback(
    () => api<OwnedCard[]>('GET', '/api/cards').then(setCards, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => void load(), [load])

  const open = (next: { card?: OwnedCard; copy?: boolean; added?: string } = {}) =>
    setForm((old) => ({ ...next, n: (old?.n ?? 0) + 1 }))
  const edit = (card: OwnedCard) => open({ card })
  const copy = (card: OwnedCard) => open({ card, copy: true })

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

  // The saved card being looked at, as it is now rather than when the panel opened.
  const viewed = form?.card && !form.copy ? (cards.find((c) => c.id === form.card!.id) ?? form.card) : undefined
  const stack = viewed?.role === 'fodder' ? cards.filter((c) => c.role === 'fodder' && c.card === viewed.card && c.level === viewed.level) : undefined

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
            <p className="text-sm text-muted-foreground">Click a card to edit it. Main cards also show their fusion check.</p>
          </CardHeader>
          <CardContent>
            <CardList cards={cards} selectedId={viewed?.id} onEdit={edit} onCopy={copy} onDelete={(c) => void remove(c)} />
          </CardContent>
        </Card>
      </main>
      {form && (
        <SidePanel
          label={viewed ? 'Card' : 'Add card'}
          title={
            viewed ? (
              <>
                <ElementIcon element={viewed.element} /> {viewed.name}
              </>
            ) : (
              'Add card'
            )
          }
          focusKey={form.n}
          onClose={() => setForm(undefined)}
        >
          {viewed && (
            <div className="mb-3">
              <CardActions card={viewed} stack={stack} onCopy={copy} onDelete={(c) => void remove(c)} />
            </div>
          )}
          {form.saved && <p role="status" className="mb-3 text-sm text-muted-foreground">Saved.</p>}
          {form.added && <p role="status" className="mb-3 text-sm text-muted-foreground">Added {form.added}{(form.times ?? 1) > 1 && `, ${form.times} times`}.</p>}
          <CardForm
            key={form.n}
            card={form.card}
            copy={form.copy}
            onSaved={(name, keep) => {
              // Adding stays open for the next card, and editing to show the result. Copying is done.
              // "Add more" also keeps what was entered, so the form isn't renewed.
              if (keep) setForm((old) => old && { ...old, added: name, times: old.added === name ? (old.times ?? 1) + 1 : 1 })
              else if (viewed) setForm((old) => old && { ...old, saved: true })
              else if (form.card) setForm(undefined)
              else open({ added: name })
              void load()
            }}
            onCancel={() => setForm(undefined)}
          />
          {viewed?.role === 'main' && !unfusable(viewed) && (
            <div className="mt-4">
              <FusionCheck cards={cards} main={viewed} toggles={toggles} onToggle={setToggles} />
            </div>
          )}
        </SidePanel>
      )}
    </div>
  )
}
