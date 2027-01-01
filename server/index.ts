import Database from 'better-sqlite3'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import cards from '../data/cards.json'
import { MAX_LEVEL } from '../src/lib/solver'
import { fixCatalog } from '../src/lib/search'
import { NO_ABILITY, unfusable, type CardRequest, type CatalogCard, type OwnedCard } from '../src/lib/types'

const DATA_DIR = resolve(process.env.DATA_DIR ?? 'appdata')
const THUMBNAIL_DIR = join(DATA_DIR, 'thumbnails')
const DIST_DIR = resolve('dist')
const PORT = Number(process.env.PORT ?? 3000)
const MIME: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.png': 'image/png', '.webp': 'image/webp',
}
const entries = fixCatalog(cards as CatalogCard[])
const catalog = new Map(entries.map((c) => [c.id, c]))

mkdirSync(THUMBNAIL_DIR, { recursive: true })
const db = new Database(join(DATA_DIR, 'mff.db'))
// One row is one card. Databases from before the catalog also hold a `card` table, which is left alone.
db.exec('CREATE TABLE IF NOT EXISTS owned (id INTEGER PRIMARY KEY, card TEXT NOT NULL, role TEXT NOT NULL, level INTEGER NOT NULL)')

class BadRequest extends Error {}
const check = (ok: unknown, message: string) => {
  if (!ok) throw new BadRequest(message)
}
const intIn = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max

async function readJson(req: IncomingMessage): Promise<CardRequest> {
  // Requiring JSON stops other websites from posting here without a CORS preflight.
  check(req.headers['content-type']?.startsWith('application/json'), 'Expected JSON')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 10_000, 'Request too large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new BadRequest('Invalid JSON')
  }
}

function parseCard(body: CardRequest): Omit<CardRequest, 'quantity'> {
  const entry = catalog.get(body?.card)
  check(entry, 'Pick a card from the list')
  const { role } = body
  check(role === 'main' || role === 'fodder', 'Invalid role')
  const { id, kind, rarity, fast } = entry!
  check(!unfusable(entry!) || role === 'main', "Fast Learners and cards with no ability can't be fodder")
  const max = MAX_LEVEL[kind][rarity - 1]
  // Fast Learners come maxed, whatever was sent.
  const level = fast ? max : entry!.ability === NO_ABILITY ? 1 : body.level
  check(intIn(level, 1, max), `Ability level must be 1-${max}`)
  return { card: id, role, level }
}

function owned(): OwnedCard[] {
  const rows = db.prepare('SELECT * FROM owned').all() as { id: number; card: string; role: OwnedCard['role']; level: number }[]
  return rows
    .flatMap((row) => {
      const entry = catalog.get(row.card)
      // The importer refuses to drop ids, so this takes a hand-edited cards.json.
      if (!entry) console.warn(`Saved card ${row.id} is not in data/cards.json: ${row.card}`)
      return entry ? [{ ...entry, ...row }] : []
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body ?? {}))
}

async function api(req: IncomingMessage, res: ServerResponse, path: string) {
  if (path === '/api/catalog' && req.method === 'GET') return send(res, 200, entries)
  const match = /^\/api\/cards(?:\/(\d+))?$/.exec(path)
  if (!match) return send(res, 404)
  const id = match[1] ? Number(match[1]) : null

  if (req.method === 'GET' && id === null) return send(res, 200, owned())
  if (id !== null && !db.prepare('SELECT 1 FROM owned WHERE id = ?').get(id)) return send(res, 404)

  if (req.method === 'DELETE' && id !== null) {
    db.prepare('DELETE FROM owned WHERE id = ?').run(id)
    return send(res, 200)
  }

  if ((req.method === 'POST' && id === null) || (req.method === 'PUT' && id !== null)) {
    const body = await readJson(req)
    const card = parseCard(body)
    // Only fodder can be added several at a time.
    const count = id === null && card.role === 'fodder' ? (body.quantity ?? 1) : 1
    check(intIn(count, 1, 999), 'Quantity must be 1-999')
    if (id === null) {
      const insert = db.prepare('INSERT INTO owned (card, role, level) VALUES (@card, @role, @level)')
      db.transaction(() => {
        for (let i = 0; i < count; i++) insert.run(card)
      })()
    } else {
      db.prepare('UPDATE owned SET card = @card, role = @role, level = @level WHERE id = @id').run({ ...card, id })
    }
    return send(res, 200)
  }
  return send(res, 405)
}

function file(res: ServerResponse, root: string, name: string) {
  const path = resolve(root, '.' + name)
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) return send(res, 404)
  res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff' })
  res.end(readFileSync(path))
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
    if (path.startsWith('/api/')) return await api(req, res, path)
    if (path.startsWith('/images/')) return file(res, THUMBNAIL_DIR, path.slice('/images'.length))
    return file(res, DIST_DIR, path === '/' ? '/index.html' : path)
  } catch (e) {
    if (e instanceof BadRequest) return send(res, 400, { error: e.message })
    console.error(e)
    send(res, 500, { error: 'Server error' })
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT} (data in ${DATA_DIR})`))
