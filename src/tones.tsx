import type { Status } from './lib/status'

/** One colour per status, shared by the badges, the dots and the filter. */
export const TONES: Record<Status['tone'], string> = {
  maxed: 'bg-emerald-600 text-white',
  ready: 'bg-sky-600 text-white',
  mobius: 'bg-violet-600 text-white',
  short: 'bg-zinc-600 text-white',
  unknown: 'bg-amber-500 text-black',
  fast: 'bg-rose-600 text-white',
  none: 'bg-stone-300 text-black',
}

export const StatusDot = ({ tone }: { tone: Status['tone'] }) => (
  <span aria-hidden="true" className={`inline-block size-3 shrink-0 rounded-full ring-1 ring-white/70 ${TONES[tone]}`} />
)
