import { Undo2Icon } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { CardPicker, CardSummary } from './CardPicker'
import { api } from './lib/api'
import { MAX_LEVEL } from './lib/solver'
import { unfusable, type CardRequest, type CatalogCard, type OwnedCard, type Role } from './lib/types'

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <Label className="grid gap-1.5">
    {label}
    {children}
  </Label>
)

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

/** What can be changed about a saved card. */
type Entry = { card: CatalogCard; role: Role; level: number }

type Props = {
  card?: OwnedCard
  copy?: boolean
  /** `keep` leaves the form as it is, to add more like it. */
  onSaved: (name: string, keep: boolean) => void
  onCancel: () => void
}

export function CardForm({ card, copy, onSaved, onCancel }: Props) {
  const [picked, setPicked] = useState<CatalogCard | undefined>(card && { ...card, id: card.card })
  const [chosenRole, setRole] = useState<Role>(card?.role ?? 'main')
  const [chosenLevel, setLevel] = useState(card?.level ?? 1)
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const editing = card && !copy
  const role: Role = picked && unfusable(picked) ? 'main' : chosenRole
  const maxLevel = picked ? MAX_LEVEL[picked.kind][picked.rarity - 1] : 10
  const level = Math.min(chosenLevel, maxLevel)
  // Editing saves as you go: what was last sent, what came before it, and saves kept in order.
  const last = useRef<Entry | undefined>(card && { card: { ...card, id: card.card }, role: card.role, level: card.level })
  const [history, setHistory] = useState<Entry[]>([])
  const [undos, setUndos] = useState(0) // renews the search box, which keeps its own text
  const queue = useRef(Promise.resolve())

  function show(entry: Entry) {
    setPicked(entry.card)
    setRole(entry.role)
    setLevel(entry.level)
  }

  function send(entry: Entry) {
    last.current = entry
    show(entry)
    const request: CardRequest = { card: entry.card.id, role: entry.role, level: entry.level }
    queue.current = queue.current
      .then(() => api('PUT', `/api/cards/${card!.id}`, request))
      .then(
        () => {
          setError('')
          onSaved(entry.card.name, false)
        },
        (err: Error) => setError(`Not saved: ${err.message}`),
      )
  }

  function change(patch: Partial<Entry>) {
    const before = last.current
    if (!editing || !before) return show({ card: picked!, role: chosenRole, level: chosenLevel, ...patch })
    const next = { card: picked ?? before.card, role: chosenRole, level: chosenLevel, ...patch }
    if (unfusable(next.card)) next.role = 'main'
    next.level = Math.min(next.level, MAX_LEVEL[next.card.kind][next.card.rarity - 1])
    if (next.card.id === before.card.id && next.role === before.role && next.level === before.level) return show(next)
    setHistory([...history, before])
    send(next)
  }

  function undo() {
    const previous = history.at(-1)!
    setHistory(history.slice(0, -1))
    setUndos(undos + 1)
    send(previous)
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (editing) return // already saved
    const keep = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'keep'
    if (!picked) return setError('Pick a card from the list')
    setSaving(true)
    setError('')
    try {
      const request: CardRequest = { card: picked.id, role, level, quantity: quantity || 1 }
      await api('POST', '/api/cards', request)
      onSaved(picked.name, keep)
      setSaving(false)
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3">
      <div className="col-span-full grid gap-2">
        <Field label="Card">
          {/* Typing clears the choice without saving anything. */}
          <CardPicker key={undos} picked={picked} onPick={(next) => (next ? change({ card: next }) : setPicked(undefined))} />
        </Field>
        <div aria-live="polite" className="text-sm">
          {picked && <CardSummary card={picked} />}
        </div>
      </div>
      {picked && unfusable(picked) ? (
        <p className="col-span-full text-sm text-muted-foreground">
          {picked.fast ? 'Fast Learner: already maxed' : 'No ability to level'}, and can't be used as fodder.
        </p>
      ) : (
        <>
          <Field label="Role">
            <NativeSelect className="w-full" value={role} onChange={(e) => change({ role: e.target.value as Role })}>
              <NativeSelectOption value="main">Main</NativeSelectOption>
              <NativeSelectOption value="fodder">Fodder</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field label="Ability level">
            <NativeSelect className="w-full" value={level} onChange={(e) => change({ level: Number(e.target.value) })}>
              {range(maxLevel).map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          {!editing && role === 'fodder' && (
            <Field label="How many">
              <Input type="number" min={1} max={999} required value={quantity || ''} onChange={(e) => setQuantity(Number(e.target.value))} />
            </Field>
          )}
        </>
      )}
      {error && <p role="alert" className="text-destructive col-span-full">{error}</p>}
      <div className="flex gap-2 col-span-full">
        {editing ? (
          <Button type="button" variant="outline" disabled={!history.length} onClick={undo}>
            <Undo2Icon />
            Undo
          </Button>
        ) : (
          <>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add'}</Button>
            <Button type="submit" value="keep" variant="secondary" disabled={saving}>Add more</Button>
            {card && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
          </>
        )}
      </div>
    </form>
  )
}
