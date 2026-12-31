import { XIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  label: string
  title: ReactNode
  /** Focus moves into the panel again whenever this changes. */
  focusKey?: number
  onClose: () => void
  children: ReactNode
}

/** Docked on the right on a desktop, full screen on a phone. */
export function SidePanel({ label, title, focusKey, onClose, children }: Props) {
  const panel = useRef<HTMLElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement>(null)

  useEffect(() => {
    const focused = document.activeElement as HTMLElement | null
    if (focused && focused !== document.body && !panel.current?.contains(focused)) opener.current = focused
    closeButton.current?.focus({ preventScroll: true })
  }, [focusKey])

  const close = () => {
    onClose()
    opener.current?.focus()
  }

  return (
    <aside
      ref={panel}
      aria-label={label}
      // A dropdown inside the panel uses Escape for itself first.
      onKeyDown={(e) => e.key === 'Escape' && !e.defaultPrevented && close()}
      className="@container fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-card p-4 lg:sticky lg:inset-auto lg:top-0 lg:h-screen lg:w-[34rem] lg:shrink-0 lg:border-l xl:w-[42rem]"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 font-medium">{title}</h2>
        <Button ref={closeButton} variant="ghost" size="icon" aria-label={`Close ${label.toLowerCase()}`} onClick={close}>
          <XIcon />
        </Button>
      </div>
      {children}
    </aside>
  )
}
