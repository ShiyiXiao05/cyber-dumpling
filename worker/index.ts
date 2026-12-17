import { duration, Kitchen, type Action } from '../src/game.ts'

interface Env {
  DB: D1Database
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
  SITE: string
}
function invalid(status = 400): never {
  throw new Response('Invalid request', { status })
}
const key = () => crypto.randomUUID()
async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('')
}
const today = (t: number) => new Date(t + 8 * 3600000).toISOString().slice(0, 10)
const validState = (s: string | null) => s && /^[a-f0-9-]{36}$/.test(s)
async function oauth(url: URL, req: Request, env: Env) {
  const callback = url.origin + '/callback'
  const state = url.searchParams.get('state')
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return invalid(503)
  if (!validState(state)) return invalid()
  if (url.pathname === '/login') {
    const nonce = key()
    const query = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: callback,
      state: nonce,
    })
    return new Response(null, {
      status: 302,
      headers: {
        Location: 'https://github.com/login/oauth/authorize?' + query,
        'Set-Cookie':
          '__Host-login=' + nonce + '.' + state + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600',
      },
    })
  }
  const [nonce, client] =
    req.headers
      .get('Cookie')
      ?.match(/(?:^|; )__Host-login=([^;]+)/)?.[1]
      .split('.') ?? []
  if (nonce !== state || !validState(client)) return invalid()
  const code = url.searchParams.get('code')
  if (!code) return Response.redirect(env.SITE)
  const token = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: callback,
    }),
  }).then((r) => r.json() as Promise<{ access_token?: string }>)
  if (!token.access_token) return invalid(401)
  const github = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: 'Bearer ' + token.access_token,
      'User-Agent': 'cyber-dumpling',
    },
  })
  if (!github.ok) return invalid(401)
  const { id, login } = (await github.json()) as { id: number; login: string }
  const session = key()
  const db = env.DB
  await db.batch([
    db
      .prepare('INSERT INTO players VALUES(?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login')
      .bind(id, login),
    db.prepare('DELETE FROM tokens WHERE expires<?').bind(Date.now()),
    db.prepare('INSERT INTO tokens VALUES(?,?,?)').bind(await digest(session), id, Date.now() + 86400000),
  ])
  return new Response(null, {
    status: 302,
    headers: {
      Location: env.SITE + '#session=' + session + '&state=' + client,
      'Set-Cookie': '__Host-login=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  })
}
export function replay(actions: Action[]) {
  if (!Array.isArray(actions) || actions.length > 20000) return invalid()
  const game = new Kitchen(true)
  let last = -1,
    pressed = false,
    lastPot = 0
  for (const action of actions) {
    if (!Array.isArray(action) || action.length !== 4) return invalid()
    const [t, kind, x, y] = action
    if (
      ![t, x, y].every(Number.isInteger) ||
      x < -100 ||
      x > 700 ||
      y < -100 ||
      y > 520 ||
      t < 0 ||
      t < last ||
      t >= duration
    )
      return invalid()
    if (kind === 'down') {
      if (pressed) return invalid()
      pressed = true
    } else if (kind === 'up' || kind === 'move') {
      if (!pressed) return invalid()
      if (kind === 'up') pressed = false
    } else return invalid()
    const pots = game.pots
    game.apply(action)
    if (game.pots > pots) {
      if (t - lastPot < 4000) return invalid()
      lastPot = t
    }
    last = t
  }
  if (!game.score) return invalid()
  return game
}
export async function leaderboard(db: D1Database, day: string | null, player: number) {
  // Pick one best pot total per player before assigning global positions.
  const sql = `WITH best AS (
 SELECT player,score,count,finished,ROW_NUMBER() OVER (
 PARTITION BY player ORDER BY score DESC,count ASC,finished ASC,id ASC) AS pick
 FROM matches WHERE score IS NOT NULL ${day ? 'AND day=?' : ''}
 ), ranks AS (
 SELECT players.id,login,score,count,ROW_NUMBER() OVER (
 ORDER BY score DESC,count ASC,finished ASC,player ASC) AS rank
 FROM best JOIN players ON player=players.id WHERE pick=1
 ) SELECT * FROM ranks WHERE rank<=100 OR id=? ORDER BY rank`
  const stmt = db.prepare(sql)
  const { results } = await (day ? stmt.bind(day, player) : stmt.bind(player)).all<{
    rank: number
    id: number
  }>()
  return { leaders: results.slice(0, 100), me: results.find((row) => row.id === player) ?? null }
}
async function route(req: Request, env: Env) {
  const url = new URL(req.url)
  const path = url.pathname
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 })
  if (req.method === 'GET' && (path === '/login' || path === '/callback')) return oauth(url, req, env)
  const db = env.DB
  const now = Date.now()
  const auth = req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{36})$/)
  const user = auth
    ? await db
        .prepare('SELECT id,login FROM players JOIN tokens ON player=id WHERE key=? AND expires>?')
        .bind(await digest(auth[1]), now)
        .first<{ id: number; login: string }>()
    : null
  if (req.method === 'GET' && path === '/ranking')
    return Response.json(
      await leaderboard(db, url.searchParams.get('period') === 'all' ? null : today(now), user?.id ?? 0),
    )
  if (!user) return invalid(401)
  if (req.method === 'GET' && path === '/me') return Response.json(user)
  if (req.method !== 'POST') return invalid(405)
  if (path === '/start') {
    const id = key()
    await db.batch([
      db.prepare('DELETE FROM matches WHERE score IS NULL AND start<?').bind(now - 86400000),
      db.prepare('INSERT INTO matches(id,player,start) VALUES(?,?,?)').bind(id, user.id, now + 3000),
    ])
    return Response.json({ id })
  }
  if (path === '/finish') {
    if (Number(req.headers.get('content-length')) > 800000) return invalid()
    const body = (await req.json().catch(() => null)) as { id: string; actions: Action[] } | null
    if (!body || typeof body.id !== 'string') return invalid()
    const match = await db
      .prepare('SELECT start,score FROM matches WHERE id=? AND player=?')
      .bind(body.id, user.id)
      .first<{ start: number; score: number | null }>()
    if (!match) return invalid()
    const end = match.start + duration
    if (match.score === null) {
      if (now < end || now - end > 23 * 3600000) return invalid()
      const game = replay(body.actions)
      await db
        .prepare(
          'UPDATE matches SET score=?,count=?,finished=?,day=? WHERE id=? AND player=? AND score IS NULL',
        )
        .bind(game.score, game.scores.length, end, today(end), body.id, user.id)
        .run()
    }
    const { me } = await leaderboard(db, today(end), user.id)
    return Response.json({ rank: me?.rank ?? null })
  }
  return invalid(404)
}
export default {
  async fetch(req: Request, env: Env) {
    let res: Response
    try {
      res = await route(req, env)
    } catch (e) {
      res = e instanceof Response ? e : new Response('Service unavailable', { status: 503 })
    }
    const result = new Response(res.body, res)
    result.headers.set('Access-Control-Allow-Origin', new URL(env.SITE).origin)
    result.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    result.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    result.headers.set('Cache-Control', 'no-store')
    result.headers.set('Referrer-Policy', 'no-referrer')
    return result
  },
}
