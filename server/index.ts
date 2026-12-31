import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { MAX_LEVEL } from '../src/lib/solver'
import type { CardInput, CardRequest } from '../src/lib/types'

const DATA_DIR = resolve(process.env.DATA_DIR ?? 'appdata')
const IMAGE_DIR = join(DATA_DIR, 'images')
const DIST_DIR = resolve('dist')
const PORT = Number(process.env.PORT ?? 3000)
const MAX_IMAGE = 5 * 1024 * 1024
// SVG is left out on purpose: it can carry scripts.
const IMAGE_TYPES: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }
const MIME: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  ...Object.fromEntries(Object.entries(IMAGE_TYPES).map(([type, ext]) => [ext, type])),
}

mkdirSync(IMAGE_DIR, { recursive: true })
const db = new Database(join(DATA_DIR, 'mff.db'))
db.exec(`CREATE TABLE IF NOT EXISTS card (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, ability TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL,
  element TEXT NOT NULL, rarity INTEGER NOT NULL, level INTEGER NOT NULL, role TEXT NOT NULL,
  quantity INTEGER NOT NULL, image TEXT)`)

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
    check(size <= MAX_IMAGE * 1.5, 'Request too large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new BadRequest('Invalid JSON')
  }
}

function parseCard(body: CardRequest): Omit<CardInput, 'image'> {
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 100) : '')
  const card = {
    name: text(body?.name), ability: text(body?.ability), element: text(body?.element),
    kind: body?.kind, source: body?.source, role: body?.role,
    rarity: body?.rarity, level: body?.level, quantity: body?.quantity,
  }
  check(card.name && card.ability, 'Name and ability are required')
  check(card.kind === 'attack' || card.kind === 'support', 'Invalid type')
  check(card.source === 'summoned' || card.source === 'dropped', 'Invalid source')
  check(card.role === 'main' || card.role === 'fodder', 'Invalid role')
  check(intIn(card.rarity, 1, 5), 'Rarity must be 1-5')
  const max = MAX_LEVEL[card.kind][card.rarity - 1]
  check(intIn(card.level, 1, max), `Ability level must be 1-${max}`)
  check(intIn(card.quantity, 1, 999), 'Quantity must be 1-999')
  return card
}

async function saveImage({ imageUrl, imageData }: CardRequest): Promise<string | undefined> {
  let type: string
  let bytes: Buffer
  if (imageData) {
    const match = /^data:([^;,]+);base64,(.*)$/s.exec(imageData)
    check(match, 'Invalid image data')
    type = match![1]
    bytes = Buffer.from(match![2], 'base64')
  } else if (imageUrl) {
    check(/^https?:\/\//i.test(imageUrl), 'Image URL must start with http or https')
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(15_000) }).catch(() => null)
    check(res?.ok, `Could not download the image (${res?.status ?? 'no response'}). Upload the file instead.`)
    type = res!.headers.get('content-type')?.split(';')[0] ?? ''
    const chunks: Uint8Array[] = []
    let size = 0
    for await (const chunk of res!.body!) {
      size += chunk.length
      check(size <= MAX_IMAGE, 'Image is over 5 MB')
      chunks.push(chunk)
    }
    bytes = Buffer.concat(chunks)
  } else return undefined
  check(IMAGE_TYPES[type], 'Image must be PNG, JPEG, WebP or GIF')
  check(bytes.length <= MAX_IMAGE, 'Image is over 5 MB')
  const file = randomUUID() + IMAGE_TYPES[type]
  writeFileSync(join(IMAGE_DIR, file), bytes)
  return file
}

/** Copies of a card share one image file, so delete it only when the last one goes. */
function dropImage(file: string | null) {
  if (file && !db.prepare('SELECT 1 FROM card WHERE image = ?').get(file)) rmSync(join(IMAGE_DIR, file), { force: true })
}

const imageExists = (file: unknown): file is string =>
  typeof file === 'string' && /^[\w-]+\.\w+$/.test(file) && existsSync(join(IMAGE_DIR, file))

function send(res: ServerResponse, status: number, body?: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body ?? {}))
}

async function api(req: IncomingMessage, res: ServerResponse, path: string) {
  const match = /^\/api\/cards(?:\/(\d+))?$/.exec(path)
  if (!match) return send(res, 404)
  const id = match[1] ? Number(match[1]) : null

  if (req.method === 'GET' && id === null) return send(res, 200, db.prepare('SELECT * FROM card ORDER BY name, id').all())

  const old = id === null ? null : (db.prepare('SELECT image FROM card WHERE id = ?').get(id) as { image: string | null } | undefined)
  if (id !== null && !old) return send(res, 404)

  if (req.method === 'DELETE' && id !== null) {
    db.prepare('DELETE FROM card WHERE id = ?').run(id)
    dropImage(old!.image)
    return send(res, 200)
  }

  if ((req.method === 'POST' && id === null) || (req.method === 'PUT' && id !== null)) {
    const body = await readJson(req)
    const card = parseCard(body)
    const image = (await saveImage(body)) ?? (imageExists(body.image) ? body.image : null)
    const row = { ...card, image }
    const columns = Object.keys(row)
    if (id === null) {
      db.prepare(`INSERT INTO card (${columns}) VALUES (${columns.map((c) => '@' + c)})`).run(row)
    } else {
      db.prepare(`UPDATE card SET ${columns.map((c) => `${c} = @${c}`)} WHERE id = @id`).run({ ...row, id })
      dropImage(old!.image)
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
    if (path.startsWith('/images/')) return file(res, IMAGE_DIR, path.slice('/images'.length))
    return file(res, DIST_DIR, path === '/' ? '/index.html' : path)
  } catch (e) {
    if (e instanceof BadRequest) return send(res, 400, { error: e.message })
    console.error(e)
    send(res, 500, { error: 'Server error' })
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT} (data in ${DATA_DIR})`))
