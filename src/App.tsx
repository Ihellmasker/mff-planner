import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CardForm } from './CardForm'
import { CardList } from './CardList'
import { FusionPanel } from './FusionPanel'
import { api } from './lib/api'
import { byAbility } from './lib/group'
import type { OwnedCard } from './lib/types'

export default function App() {
  const [cards, setCards] = useState<OwnedCard[]>([])
  const [editing, setEditing] = useState<{ card?: OwnedCard; copy?: boolean; n: number }>({ n: 0 })
  const [formOpen, setFormOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number>()
  const [error, setError] = useState('')

  const load = useCallback(
    () => api<OwnedCard[]>('GET', '/api/cards').then(setCards, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => void load(), [load])

  const open = (card?: OwnedCard, copy?: boolean) => {
    setEditing((e) => ({ card, copy, n: e.n + 1 }))
    if (card) {
      setFormOpen(true)
      document.getElementById('card-form')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const select = (card: OwnedCard) => {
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
    if (doomed.some((card) => card.id === editing.card?.id)) open()
    await load()
  }

  const selected = cards.find((c) => c.id === selectedId && c.role === 'main')

  return (
    <div className="flex items-start">
      <main className="mx-auto grid max-w-6xl min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-4">
        <h1 className="text-2xl font-semibold">MFF Planner</h1>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Card id="card-form">
          <details open={formOpen} onToggle={(e) => setFormOpen(e.currentTarget.open)}>
            <summary className="cursor-pointer px-4 font-medium">
              {editing.card && !editing.copy ? `Edit ${editing.card.name}` : 'Add card'}
            </summary>
            <CardContent className="@container pt-4">
              <CardForm
                key={editing.n}
                card={editing.card}
                copy={editing.copy}
                abilities={byAbility(cards).map((g) => ({ label: g.ability, element: g.element }))}
                onSaved={() => {
                  open()
                  void load()
                }}
                onCancel={() => open()}
              />
            </CardContent>
          </details>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>My cards ({cards.length})</CardTitle>
            <p className="text-sm text-muted-foreground">Click a main card to check its fusions.</p>
          </CardHeader>
          <CardContent>
            <CardList cards={cards} selectedId={selectedId} onSelect={select} onEdit={(c) => open(c)} onCopy={(c) => open(c, true)} onDelete={(c) => void remove(c)} />
          </CardContent>
        </Card>
      </main>
      <FusionPanel
        cards={cards}
        main={selected}
        onClose={() => {
          setSelectedId(undefined)
          document.querySelector<HTMLElement>('button[title="Show fusion check"][aria-pressed="true"]')?.focus()
        }}
      />
    </div>
  )
}
