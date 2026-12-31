import { statuses } from './status'
import type { OwnedCard } from './types'

// The fodder search is slow enough to freeze the page, so it runs here.
onmessage = ({ data }: MessageEvent<{ key: string; main: OwnedCard; fodder: OwnedCard[] }>) =>
  postMessage({ key: data.key, status: statuses(data.main, data.fodder) })
