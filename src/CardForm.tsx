import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { api } from './lib/api'
import { MAX_LEVEL } from './lib/solver'
import type { CardInput, CardRequest, OwnedCard } from './lib/types'

const blank: CardInput = {
  name: '', ability: '', kind: 'attack', source: 'summoned', element: '',
  rarity: 3, level: 1, role: 'fodder', quantity: 1, image: null,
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

type Props = { card?: OwnedCard; copy?: boolean; onSaved: () => void; onCancel: () => void }

export function CardForm({ card, copy, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<CardInput>(card ?? blank)
  const [imageUrl, setImageUrl] = useState('')
  const [file, setFile] = useState<File>()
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
      const request: CardRequest = { ...form, level: Math.min(form.level, maxLevel) }
      if (file) request.imageData = await readFile(file)
      else if (imageUrl) request.imageUrl = imageUrl
      await api(editing ? 'PUT' : 'POST', editing ? `/api/cards/${card.id}` : '/api/cards', request)
      onSaved()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Card id="card-form">
      <CardHeader>
        <CardTitle>{editing ? `Edit ${card.name}` : 'Add card'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Card name">
            <Input required value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label="Ability">
            <Input required value={form.ability} onChange={(e) => set({ ability: e.target.value })} />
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
          <Field label="Quantity">
            <Input type="number" min={1} max={999} required value={form.quantity || ''} onChange={(e) => set({ quantity: Number(e.target.value) })} />
          </Field>
          <Field label="Element (optional)">
            <Input value={form.element} onChange={(e) => set({ element: e.target.value })} />
          </Field>
          <Field label="Image URL">
            <Input type="url" value={imageUrl} disabled={!!file} onChange={(e) => setImageUrl(e.target.value)} />
          </Field>
          <Field label={form.image ? 'Replace image (file)' : 'Or image file'}>
            <Input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0])} />
          </Field>
          {error && <p role="alert" className="text-destructive sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save' : 'Add'}</Button>
            {card && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
