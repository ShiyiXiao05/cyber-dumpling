import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import service, { replay, leaderboard } from './index.ts'
import { pleat, duration } from '../src/game.ts'

test('the last instant of the cooking meter bursts all three dumplings and removes all heat points', () => {
  const actions = play()
  const drop = actions.at(-3)[0]
  for (const action of actions.slice(-2)) action[0] = drop + 5500
  const burned = replay(actions)
  assert.equal(burned.simmer, 1)
  assert.equal(burned.score, 240)
  actions.at(-2)[0]--
  assert.ok(replay(actions).score > 240)
})
function play() {
  const actions = []
  let time = 0
  function drag(...points) {
    for (const [i, [x, y]] of points.entries())
      actions.push([(time += 45), i ? 'move' : 'down', Math.round(x), Math.round(y)])
    const [, , x, y] = actions.at(-1)
    actions.push([(time += 50), 'up', x, y])
  }
  for (const x of [86, 514]) drag([x, 108], [300, 220])
  drag(...Array.from({ length: 35 }, (_, i) => [300 + 80 * Math.sin(i * 0.4), 219 + 80 * Math.cos(i * 0.4)]))
  for (let i = 0; i < 3; i++) {
    drag(...Array.from({ length: 7 }, (_, j) => (j % 2 ? [258, 150] : [342, 234])))
    drag([300, 380])
    drag([75, 240], [300, 205])
    drag([300, 340], [300, 90])
    for (let j = 0; j < 6; j++) {
      const { x, y } = pleat(j)
      drag([x, y])
    }
  }
  for (let i = 0; i < 3; i++) drag([135 + 165 * i, 71], [300, 260])
  time += 3650
  drag([300, 230])
  return actions
}
function db() {
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  return {
    prepare(query) {
      const statement = sql.prepare(query)
      return {
        bind(...values) {
          return {
            all: () => ({ results: statement.all(...values) }),
            first: () => statement.get(...values),
            run: () => statement.run(...values),
          }
        },
      }
    },
    sql,
  }
}
test('only completed pots score and events must be chronological, in bounds and before timeout', () => {
  const actions = play()
  assert.equal(replay(actions).score, 300)
  for (const bad of [
    actions.slice(0, -2),
    [...actions, [duration, 'down', 10, 10]],
    [...actions, actions[0]],
    [[0, 'down', 999, 1], ...actions],
    [[1, 'move', 1, 1], ...actions],
  ]) {
    assert.throws(
      () => replay(bad),
      (e) => e.status === 400,
    )
  }
})
test('daily and all-time rankings select one best per player, then quality and finish time', async () => {
  const data = db()
  data.sql.exec(`INSERT INTO players VALUES(1,'xiaoming'),(2,'ping');
 INSERT INTO matches VALUES
 ('a',1,0,'today',200,6,50),('b',1,0,'today',200,3,55),
 ('c',2,0,'today',200,3,54),('d',1,0,'yesterday',288,3,10);`)
  const day = await leaderboard(data, 'today', 1)
  assert.equal(day.me.rank, 2)
  assert.equal(day.me.count, 3)
  const all = await leaderboard(data, null, 1)
  assert.equal(all.leaders.length, 2)
  assert.equal(all.me.rank, 1)
  assert.equal(all.me.score, 288)
})
test('finish verifies elapsed time and ownership, replaying the request does not duplicate scores', async () => {
  const data = db()
  const env = { DB: data, SITE: 'https://example.org/' }
  const session = crypto.randomUUID()
  const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(session))).toString(
    'hex',
  )
  data.sql.exec(`INSERT INTO players VALUES(1,'lin'),(2,'peng');
 INSERT INTO tokens VALUES('${hash}',1,${Date.now() + 10000});
 INSERT INTO matches(id,player,start) VALUES('game',2,${Date.now()});`)
  async function submit() {
    return service.fetch(
      new Request('https://api.example.org/finish', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + session },
        body: JSON.stringify({ id: 'game', actions: play() }),
      }),
      env,
    )
  }
  assert.equal((await submit()).status, 400)
  data.sql.exec('UPDATE matches SET player=1')
  assert.equal((await submit()).status, 400)
  data.sql.exec('UPDATE matches SET start=' + (Date.now() - duration - 100))
  for (let i = 0; i < 2; i++) assert.deepEqual(await (await submit()).json(), { rank: 1 })
  assert.equal((await leaderboard(data, null, 1)).leaders.length, 1)
})
