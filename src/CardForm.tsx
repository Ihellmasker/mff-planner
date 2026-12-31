import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { AbilityInput, type AbilityOption } from './AbilityInput'
import { ElementPicker } from './Element'
import { api } from './lib/api'
import { MAX_LEVEL } from './lib/solver'
import type { CardInput, CardRequest, OwnedCard } from './lib/types'

const blank: CardInput = {
  name: '', ability: '', kind: 'attack', source: 'summoned', element: 'None',
  rarity: 3, level: 1, role: 'fodder', image: null,
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <Label className="grid gap-1.5">
    {label}
    {children}
  </Label>
)

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

const readFile = (file: File) =>
  new Promise<string>((ok, fail) => {
    const reader = new FileReader()
    reader.onload = () => ok(reader.result as string)
    reader.onerror = () => fail(new Error('Could not read the file'))
    reader.readAsDataURL(file)
  })

type Props = {
  card?: OwnedCard
  copy?: boolean
  abilities: AbilityOption[]
  onSaved: (name: string) => void
  onCancel: () => void
}

export function CardForm({ card, copy, abilities, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<CardInput>(card ?? blank)
  const [file, setFile] = useState<File>()
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (changes: Partial<CardInput>) => setForm((f) => ({ ...f, ...changes }))
  const maxLevel = MAX_LEVEL[form.kind][form.rarity - 1]
  const editing = card && !copy

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const typed = form.ability.trim()
      // Reuse the saved spelling so fodder keeps matching.
      const ability = abilities.find((a) => a.label.toLowerCase() === typed.toLowerCase())?.label ?? typed
      const request: CardRequest = { ...form, ability, quantity: quantity || 1, level: Math.min(form.level, maxLevel) }
      if (file) request.imageData = await readFile(file)
      await api(editing ? 'PUT' : 'POST', editing ? `/api/cards/${card.id}` : '/api/cards', request)
      onSaved(request.name)
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <>
        <form onSubmit={submit} className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-4">
          <Field label="Card name">
            <Input required value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label="Ability">
            <AbilityInput
              required
              options={abilities}
              value={form.ability}
              onChange={(ability) => {
                // A known ability brings its element with it.
                const element = abilities.find((a) => a.label === ability)?.element
                set({ ability, ...(element && { element }) })
              }}
            />
          </Field>
          <Field label="Type">
            <NativeSelect className="w-full" value={form.kind} onChange={(e) => set({ kind: e.target.value as CardInput['kind'] })}>
              <NativeSelectOption value="attack">Attack</NativeSelectOption>
              <NativeSelectOption value="support">Support</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field label="Source">
            <NativeSelect className="w-full" value={form.source} onChange={(e) => set({ source: e.target.value as CardInput['source'] })}>
              <NativeSelectOption value="summoned">Summoned</NativeSelectOption>
              <NativeSelectOption value="dropped">Dropped</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field label="Rarity">
            <NativeSelect className="w-full" value={form.rarity} onChange={(e) => set({ rarity: Number(e.target.value) })}>
              {range(5).map((n) => <NativeSelectOption key={n} value={n}>{n}★</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field label="Ability level">
            <NativeSelect className="w-full" value={Math.min(form.level, maxLevel)} onChange={(e) => set({ level: Number(e.target.value) })}>
              {range(maxLevel).map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field label="Role">
            <NativeSelect className="w-full" value={form.role} onChange={(e) => set({ role: e.target.value as CardInput['role'] })}>
              <NativeSelectOption value="main">Main</NativeSelectOption>
              <NativeSelectOption value="fodder">Fodder</NativeSelectOption>
            </NativeSelect>
          </Field>
          {!editing && form.role === 'fodder' && (
            <Field label="How many">
              <Input type="number" min={1} max={999} required value={quantity || ''} onChange={(e) => setQuantity(Number(e.target.value))} />
            </Field>
          )}
          <Field label={form.image ? 'Replace image' : 'Image'}>
            <Input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0])} />
          </Field>
          <ElementPicker value={form.element} onChange={(element) => set({ element })} />
          {error && <p role="alert" className="text-destructive col-span-full">{error}</p>}
          <div className="flex gap-2 col-span-full">
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save' : 'Add'}</Button>
            {card && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
          </div>
        </form>
    </>
  )
}
