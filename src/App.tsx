import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CardForm } from './CardForm'
import { FusionPanel } from './FusionPanel'
import { api } from './lib/api'
import type { OwnedCard } from './lib/types'

export default function App() {
  const [cards, setCards] = useState<OwnedCard[]>([])
  const [editing, setEditing] = useState<{ card?: OwnedCard; copy?: boolean; n: number }>({ n: 0 })
  const [error, setError] = useState('')

  const load = useCallback(
    () => api<OwnedCard[]>('GET', '/api/cards').then(setCards, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => void load(), [load])

  const open = (card?: OwnedCard, copy?: boolean) => {
    setEditing((e) => ({ card, copy, n: e.n + 1 }))
    document.getElementById('card-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function remove(card: OwnedCard) {
    if (!confirm(`Delete ${card.name}?`)) return
    await api('DELETE', `/api/cards/${card.id}`).catch((e: Error) => setError(e.message))
    if (editing.card?.id === card.id) open()
    await load()
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-2 lg:items-start">
      <h1 className="text-2xl font-semibold lg:col-span-2">MFF Planner</h1>
      {error && <p role="alert" className="text-destructive lg:col-span-2">{error}</p>}
      <div className="grid gap-4">
        <CardForm
          key={editing.n}
          card={editing.card}
          copy={editing.copy}
          onSaved={() => {
            open()
            void load()
          }}
          onCancel={() => open()}
        />
        <FusionPanel cards={cards} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>My cards ({cards.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3">
            {cards.map((card) => (
              <li key={card.id} className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-0">
                {card.image ? (
                  <img src={`/images/${card.image}`} alt="" className="size-16 rounded object-cover" />
                ) : (
                  <div className="size-16 rounded bg-muted" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {card.name} <Badge variant={card.role === 'main' ? 'default' : 'secondary'}>{card.role}</Badge>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {card.rarity}★ {card.ability} Lv{card.level} · {card.kind}, {card.source}
                    {card.element && `, ${card.element}`} · x{card.quantity}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => open(card)}>Edit</Button>
                  <Button variant="outline" size="sm" onClick={() => open(card, true)}>Copy</Button>
                  <Button variant="destructive" size="sm" onClick={() => void remove(card)}>Delete</Button>
                </div>
              </li>
            ))}
            {!cards.length && <li className="text-muted-foreground">No cards yet.</li>}
          </ul>
        </CardContent>
      </Card>
    </main>
  )
}
