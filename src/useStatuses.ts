import { useEffect, useMemo, useRef, useState } from 'react'
import { fodderFor, statusKey, type Status } from './lib/status'
import type { OwnedCard } from './lib/types'

/**
 * Badges for every main card, filled in as the worker finishes them.
 * `current` is undefined while a card is being checked; `lastKnown` keeps its previous answer for sorting.
 */
export function useStatuses(cards: OwnedCard[]) {
  const [results, setResults] = useState(new Map<string, Status[]>())
  const worker = useRef<Worker>(null)
  const sent = useRef(new Set<string>())
  const previous = useRef(new Map<number, Status[]>())

  const jobs = useMemo(
    () =>
      cards
        .filter((c) => c.role === 'main')
        .map((main) => {
          const fodder = fodderFor(main, cards)
          return { key: statusKey(main, fodder), main, fodder }
        }),
    [cards],
  )

  useEffect(() => {
    const started = new Worker(new URL('./lib/status.worker.ts', import.meta.url), { type: 'module' })
    started.onmessage = ({ data }) => setResults((old) => new Map(old).set(data.key, data.status))
    worker.current = started
    const asked = sent.current
    return () => {
      started.terminate()
      asked.clear()
    }
  }, [])

  useEffect(() => {
    for (const job of jobs) {
      if (sent.current.has(job.key)) continue
      sent.current.add(job.key)
      worker.current?.postMessage(job)
    }
  }, [jobs])

  return useMemo(() => {
    const current = new Map<number, Status[]>()
    for (const { key, main } of jobs) {
      const status = results.get(key)
      if (!status) continue
      current.set(main.id, status)
      previous.current.set(main.id, status)
    }
    return { current, lastKnown: new Map(previous.current), pending: jobs.length - current.size }
  }, [jobs, results])
}
