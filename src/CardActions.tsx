import { CopyIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import type { OwnedCard } from './lib/types'

/** The label is read out by screen readers and shown on hover. */
function IconButton({ label, variant = 'outline', ...props }: ComponentProps<typeof Button> & { label: string }) {
  return <Button variant={variant} size="icon-sm" aria-label={label} title={label} {...props} />
}

type Props = {
  card: OwnedCard
  /** The identical fodder cards, when acting on a stack of them. */
  stack?: OwnedCard[]
  onEdit?: (card: OwnedCard, stack?: OwnedCard[]) => void
  onCopy: (card: OwnedCard) => void
  onDelete: (cards: OwnedCard[]) => void
}

export function CardActions({ card, stack, onEdit, onCopy, onDelete }: Props) {
  const one = stack && stack.length > 1 ? ' one' : ''
  return (
    <div className="flex gap-1">
      {onEdit && (
        <IconButton label={`Edit${one}`} onClick={() => onEdit(card, stack)}>
          <PencilIcon />
        </IconButton>
      )}
      <IconButton label="Copy" onClick={() => onCopy(card)}>
        <CopyIcon />
      </IconButton>
      <IconButton label={`Delete${one}`} variant="destructive" onClick={() => onDelete([card])}>
        <Trash2Icon />
      </IconButton>
      {stack && stack.length > 1 && (
        // Keeps a word, so it can't be mistaken for deleting one.
        <Button variant="destructive" size="sm" aria-label="Delete all" title="Delete all" onClick={() => onDelete(stack)}>
          <Trash2Icon />
          All
        </Button>
      )}
    </div>
  )
}
