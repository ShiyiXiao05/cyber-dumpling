import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  ChevronLeft,
  CircleUserRound,
  Coffee,
  Download,
  Flame,
  House,
  Music,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import '@fontsource/ma-shan-zheng'
import './style.css'
import { at, backdrop, dough } from './art'
import { duration, heat, Kitchen, recipes, skins, stages, type Action } from './game'
import { draw, finished, FoldMotion } from './paint'
import { enable, pop, rustle, settings } from './audio'
import { acceptLogin, api, login, loginEnabled, request, type Board, type Submission, type User } from './api'

type Dialog = 'help' | 'ranking' | 'sound' | 'account' | 'confirm' | 'race'
type Page = 'home' | 'menu' | 'play' | 'result'
type Stats = { best: number; total: number; recipes: number[]; music: boolean; effects: boolean }
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Private browsing may disable storage. */
  }
}
function Portrait({ id }: { id: number }) {
  return <img className="avatar" alt="" src={'https://avatars.githubusercontent.com/u/' + id + '?s=80'} />
}
function Ranking() {
  const [day, setDay] = useState(true)
  const [board, setBoard] = useState<Board>()
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    setBoard(undefined)
    setError('')
    request<Board>('/ranking?period=' + (day ? 'day' : 'all'))
      .then((v) => {
        if (active) setBoard(v)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [day, attempt])
  return (
    <>
      <h2>饺子排行榜</h2>
      <div className="row">
        {['今日榜', '历史榜'].map((name, i) => (
          <button key={name} className={day === (i === 0) ? 'green' : ''} onClick={() => setDay(i === 0)}>
            {name}
          </button>
        ))}
      </div>
      <p>{day ? '北京时间每日零点更新' : '每位玩家的历史最佳成绩'}</p>
      {error ? (
        <p>
          {error} {api && <button onClick={() => retry(attempt + 1)}>重试</button>}
        </p>
      ) : !board ? (
        <p>正在加载…</p>
      ) : (
        <>
          {board.me && (
            <b>
              我的排名　#{board.me.rank}　{board.me.score} 分
            </b>
          )}
          {!board.leaders.length && (
            <p>
              {loginEnabled
                ? '还没有人上榜，来挑战第一锅吧！'
                : '暂时还没有上榜记录。GitHub 登录开放后可提交成绩。'}
            </p>
          )}
          <div className="leaders">
            {board.leaders.map((r) => (
              <div key={r.id}>
                <strong>{r.rank}</strong>
                <Portrait id={r.id} />
                <span>{r.login}</span>
                <small>{r.count} 只</small>
                <b>{r.score} 分</b>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
function ResultPlate({ game, skin, recipe }: { game: Kitchen; skin: number; recipe: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.clearRect(0, 0, 520, 250)
    at(c, 260, 120, 1.07, 0, () => finished(c, game.lastPot, skin, recipe, game.simmer === 1))
  }, [game, skin, recipe])
  function download() {
    const output = document.createElement('canvas')
    output.width = 1040
    output.height = 770
    const c = output.getContext('2d')!
    c.fillStyle = '#ffe3af'
    c.fillRect(0, 0, 1040, 770)
    c.textAlign = 'center'
    c.fillStyle = '#612d18'
    c.font = '72px "Ma Shan Zheng"'
    c.fillText('赛博饺子馆', 520, 108)
    c.drawImage(ref.current!, 0, 125)
    c.font = 'bold 36px sans-serif'
    c.fillText(skins[skin] + '面皮 · ' + recipes[recipe] + '馅　' + game.score + ' 分', 520, 695)
    const link = document.createElement('a')
    link.download = '我的饺子.png'
    link.href = output.toDataURL()
    link.click()
  }
  return (
    <>
      <canvas className="dish" ref={ref} width="1040" height="500" />
      <button onClick={download}>
        <Download />
        保存图片
      </button>
    </>
  )
}
function Game({
  game,
  start,
  recipe,
  skin,
  finish,
  actions,
}: {
  game: Kitchen
  start: number
  recipe: number
  skin: number
  finish: () => void
  actions: Action[]
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [motion] = useState(() => new FoldMotion())
  const [overcooked, setOvercooked] = useState(false)
  const [time, setTime] = useState(game.timed ? -3 : 0)
  const [, refresh] = useState(0)
  const finger = useRef<number | null>(null)
  const lastNoise = useRef(0)
  const previous = useRef(-4)
  const done = useRef(false)
  const elapsed = () => Math.floor(Date.now() - start)
  useEffect(() => {
    let id = 0,
      frame = -10000
    function tick() {
      const t = elapsed()
      if (done.current) return
      if (game.timed && t >= duration) {
        done.current = true
        finish()
        return
      }
      if (t - frame >= (game.step === 4 || game.step === 5 ? 15 : 30)) {
        frame = t
        const seconds = Math.floor(t / 1000)
        setTime(seconds)
        if (seconds !== previous.current && game.timed && (seconds <= 0 || seconds >= 170))
          pop(seconds === 0 ? 880 : 460)
        previous.current = seconds
        if (t >= 0) draw(canvas.current!, game, t, recipe, skin, motion)
        const burst = game.step === 7 && heat(t - game.boiledAt) === 1
        if (burst !== overcooked) {
          setOvercooked(burst)
          if (burst) pop(154)
        }
        if (game.step === 7 && t - lastNoise.current > 330) {
          rustle(true)
          lastNoise.current = t
        }
      }
      id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [start, game, finish, motion, overcooked])
  function handle(e: React.PointerEvent<HTMLCanvasElement>, kind: Action[1]) {
    const t = elapsed()
    if (t < 0 || (game.timed && t >= duration)) return
    if (kind === 'down') {
      if (finger.current !== null) return
      finger.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (e.pointerId !== finger.current) return
    if (kind === 'up') finger.current = null
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round((600 * (e.clientX - rect.left)) / rect.width)
    const y = Math.round((420 * (e.clientY - rect.top)) / rect.height)
    if (kind === 'move' && game.timed && actions.length && t - actions[actions.length - 1][0] < 14) return
    const action: Action = [t, kind, Math.max(-100, Math.min(700, x)), Math.max(-100, Math.min(520, y))]
    if (game.timed) actions.push(action)
    const before = game.step,
      folds = game.folds.length
    game.apply(action)
    if (game.step !== before || folds !== game.folds.length) pop(540 + game.step * 46)
    else if (kind === 'down') pop(350)
    if (kind === 'move' && t - lastNoise.current > 125 && game.step <= 2) {
      rustle()
      lastNoise.current = t
    }
    if (!game.timed && game.pots) {
      done.current = true
      finish()
      return
    }
    refresh((x) => x + 1)
  }
  const left = 180 - Math.max(0, time)
  return (
    <div className="game">
      <div className="status">
        {game.timed ? (
          <>
            <b className={left <= 10 ? 'red' : ''}>
              <Timer />
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
            </b>
            <b>{game.score} 分</b>
          </>
        ) : (
          <b>
            {recipes[recipe]} · {skins[skin]}皮
          </b>
        )}
        <span>
          第 {game.pots + 1} 锅　{game.tray.length} / 3 只
        </span>
      </div>
      <h2>{stages[game.step]}</h2>
      <div className="tip" aria-live="polite">
        {overcooked && game.step === 7 ? '火候 0 分，点一下锅捞出饺子' : game.tip}
      </div>
      <canvas
        ref={canvas}
        width="1200"
        height="840"
        aria-label={overcooked && game.step === 7 ? '煮烂了，点锅捞出' : game.tip}
        onPointerDown={(e) => handle(e, 'down')}
        onPointerMove={(e) => handle(e, 'move')}
        onPointerUp={(e) => handle(e, 'up')}
        onPointerCancel={(e) => handle(e, 'up')}
      />
      {!game.timed && game.step >= 2 && game.step <= 5 && (
        <div className="row">
          <button
            onClick={() => {
              game.resetSkin()
              refresh((v) => v + 1)
            }}
          >
            <RotateCcw />
            重新擀皮
          </button>
          {game.step >= 4 && (
            <button
              onClick={() => {
                game.step = 3
                game.portion = null
                game.folds = []
                game.offsets = []
                refresh((v) => v + 1)
              }}
            >
              重新放馅
            </button>
          )}
        </div>
      )}
      {time < 0 && (
        <div className="countdown" key={time}>
          {-time}
        </div>
      )}
    </div>
  )
}
acceptLogin()
function App() {
  const bg = useRef<HTMLCanvasElement>(null)
  const [layout, setLayout] = useState({ s: 1, mobile: false })
  const [page, show] = useState<Page>('home')
  const [dialog, open] = useState<Dialog>()
  const [recipe, choose] = useState(0)
  const [skin, color] = useState(0)
  const [stats, setStats] = useState<Stats>(() =>
    read('dumpling', { total: 0, best: 0, recipes: [], music: true, effects: true }),
  )
  const [round, setRound] = useState({ game: new Kitchen(false), start: 0, actions: [] as Action[], id: '' })
  const [user, setUser] = useState<User>()
  const [info, setInfo] = useState('')
  const [pending, setPending] = useState<Submission | null>(() => read('pending', null))
  const [waiting, setWaiting] = useState(false)
  const { game } = round
  const playing = page === 'play'
  const home = page === 'home'
  useLayoutEffect(() => {
    const canvas = bg.current!
    // WebKit can run this effect before external CSS sizes the canvas (300 × 150).
    // Measure the full-screen container and share its scale with the controls.
    const container = canvas.parentElement!
    let width = 0,
      height = 0
    function resize() {
      const w = container.clientWidth || window.innerWidth
      const h = container.clientHeight || window.innerHeight
      if (!w || !h || (w === width && h === height)) return
      width = w
      height = h
      setLayout(backdrop(canvas, home, w, h))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [home])
  useEffect(() => {
    settings(stats.music, stats.effects)
    save('dumpling', stats)
  }, [stats])
  useEffect(() => {
    if (sessionStorage.getItem('session'))
      request<User>('/me')
        .then(setUser)
        .catch(() => setInfo('登录已过期，请重新登录'))
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') open(undefined)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  function goHome() {
    open(undefined)
    show('home')
    setInfo('')
  }
  async function begin(timed: boolean, guest = false) {
    if (waiting) return
    let id = ''
    setInfo('')
    if (timed) {
      choose(0)
      color(0)
      if (user && !guest) {
        setWaiting(true)
        try {
          id = (await request<{ id: string }>('/start', {})).id
        } catch {
          setInfo('连接失败，请重试或选择游客练习')
          return
        } finally {
          setWaiting(false)
        }
      }
    }
    setRound({ game: new Kitchen(timed), start: Date.now() + (timed ? 3000 : 0), actions: [], id })
    open(undefined)
    show('play')
  }
  async function submit(payload: Submission) {
    setWaiting(true)
    setInfo('正在提交…')
    try {
      const result = await request<{ rank: number | null }>('/finish', payload)
      setInfo(result.rank ? '今日最佳排名　#' + result.rank : '成绩已保存')
      setPending(null)
      localStorage.removeItem('pending')
    } catch (e) {
      setPending(payload)
      save('pending', payload)
      setInfo((e as Error).message + '，本局已保存在本机')
    } finally {
      setWaiting(false)
    }
  }
  function finish() {
    open(undefined)
    pop(960)
    show('result')
    setStats((old) => ({
      ...old,
      total: old.total + game.scores.length,
      best: game.timed ? Math.max(old.best, game.score) : old.best,
      recipes: game.pots ? [...new Set([...old.recipes, recipe])] : old.recipes,
    }))
    if (round.id && game.score) void submit({ id: round.id, actions: round.actions })
  }
  const { s, mobile } = layout
  return (
    <main onPointerDownCapture={enable} onClickCapture={() => pop(405)}>
      <canvas ref={bg} className="scene" aria-hidden="true" />
      <header>
        {home ? (
          <button onClick={() => open('help')}>
            <BookOpen />
            玩法说明
          </button>
        ) : (
          <button onClick={() => (playing ? open('confirm') : goHome())}>
            <ChevronLeft />
            返回首页
          </button>
        )}
        <nav>
          {!playing && (
            <button onClick={() => open('ranking')}>
              <Trophy />
              排行榜
            </button>
          )}
          <button className="icon" aria-label="声音设置" onClick={() => open('sound')}>
            {stats.music || stats.effects ? <Volume2 /> : <VolumeX />}
          </button>
          {!playing && (
            <button onClick={() => open('account')}>
              {user ? <Portrait id={user.id} /> : <CircleUserRound />}
              {user || !loginEnabled ? '我的' : '登录'}
            </button>
          )}
        </nav>
      </header>
      <div
        className={'stage ' + (mobile ? 'vertical' : '')}
        style={{ transform: 'translate(-50%,-50%) scale(' + s + ')' }}
      >
        {home && (
          <>
            <div className="brand">
              <h1>赛博饺子馆</h1>
              <span>手作</span>
            </div>
            <div className="motto">
              <i />
              今天，包点开心的。
              <i />
            </div>
            <div className="steam">
              <i />
              <i />
              <i />
            </div>
            <div className="modes row">
              <button className="green" onClick={() => show('menu')}>
                <Coffee />
                休闲模式
              </button>
              <button className="chili" onClick={() => open('race')}>
                <Timer />
                180 秒挑战
              </button>
            </div>
            <div className="record">
              <Trophy />
              个人最佳　{stats.best} 分
            </div>
          </>
        )}
        {page === 'menu' && (
          <div className="menu">
            <h2>今天包什么？</h2>
            <h3>挑一种馅料</h3>
            <div className="options">
              {recipes.map((r, i) => (
                <button key={i} className={recipe === i ? 'green' : ''} onClick={() => choose(i)}>
                  {r}
                </button>
              ))}
            </div>
            <h3>选一款面皮</h3>
            <div className="row">
              {skins.map((r, i) => (
                <button key={i} className={skin === i ? 'green' : ''} onClick={() => color(i)}>
                  <i style={{ background: dough[i] }} />
                  {r}
                </button>
              ))}
            </div>
            <button className="chili large" onClick={() => begin(false)}>
              <Flame />
              开始包饺子
            </button>
          </div>
        )}
        {playing && <Game {...round} finish={finish} skin={skin} recipe={recipe} />}
        {page === 'result' && (
          <div className="result">
            <h2>{game.timed ? '时间到！' : game.simmer === 1 ? '煮烂了，火候 0 分' : '热腾腾，出锅啦！'}</h2>
            <h3>
              {game.score} 分　·　{game.scores.length} 只　·　平均 {game.average.toFixed(1)} 分
            </h3>
            {!game.timed ? (
              <ResultPlate game={game} skin={skin} recipe={recipe} />
            ) : (
              <>
                <p>个人最佳　{stats.best} 分</p>
                <p>
                  {info || (!game.pots ? '下次记得在计时结束前捞出饺子！' : '游客练习 · 成绩仅保存在本机')}
                </p>
                {pending && user && (
                  <button disabled={waiting} onClick={() => submit(pending)}>
                    重试提交
                  </button>
                )}
                <button onClick={() => open('ranking')}>
                  <Trophy />
                  排行榜
                </button>
              </>
            )}
            <div className="row">
              <button onClick={goHome}>
                <House />
                首页
              </button>
              <button
                className="chili"
                disabled={waiting}
                onClick={() => (game.timed ? open('race') : begin(false))}
              >
                <RotateCcw />
                再来一锅
              </button>
            </div>
          </div>
        )}
      </div>
      {dialog && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) open(undefined)
          }}
        >
          <section role="dialog" aria-modal="true">
            <button className="close icon" aria-label="关闭" onClick={() => open(undefined)}>
              <X />
            </button>
            {dialog === 'help' && (
              <>
                <h2>包饺子小窍门</h2>
                <ol>
                  <li>食材拖入碗中，画圈拌匀。</li>
                  <li>左右、上下擀圆面皮，把馅放在正中间。</li>
                  <li>从下往上对折，沿着边缘捏出六道褶。</li>
                  <li>每三只煮一锅，指针进入绿区时捞出。</li>
                </ol>
                <p>每只满分 100 分。调馅 10 分，擀皮和放馅各 20 分，捏褶 30 分，火候 20 分。</p>
                <button className="green" onClick={() => open(undefined)}>
                  学会了
                </button>
              </>
            )}
            {dialog === 'ranking' && <Ranking />}
            {dialog === 'sound' && (
              <>
                <h2>声音设置</h2>
                {(['music', 'effects'] as const).map((k) => (
                  <div className="switch" key={k}>
                    {k === 'music' ? (
                      <>
                        <Music />
                        背景音乐
                      </>
                    ) : (
                      <>
                        <Volume2 />
                        厨房音效
                      </>
                    )}
                    <button
                      className={stats[k] ? 'green' : ''}
                      onClick={() => setStats({ ...stats, [k]: !stats[k] })}
                    >
                      {stats[k] ? '开启' : '关闭'}
                    </button>
                  </div>
                ))}
              </>
            )}
            {dialog === 'account' && (
              <>
                <h2>{user?.login || '我的厨房'}</h2>
                <p>
                  累计包了 {stats.total} 只饺子　·　体验过 {stats.recipes.length} / 4 种馅
                </p>
                {user ? (
                  <>
                    {pending && (
                      <button disabled={waiting} onClick={() => submit(pending)}>
                        重试提交成绩
                      </button>
                    )}
                    <p>{info}</p>
                    <button
                      onClick={() => {
                        sessionStorage.removeItem('session')
                        setUser(undefined)
                        open(undefined)
                      }}
                    >
                      退出登录
                    </button>
                  </>
                ) : loginEnabled ? (
                  <>
                    <p>使用 GitHub 账号登录，参与在线排名。</p>
                    <button className="green" onClick={login}>
                      使用 GitHub 登录
                    </button>
                  </>
                ) : (
                  <p>本机最佳成绩　{stats.best} 分</p>
                )}
              </>
            )}
            {dialog === 'confirm' && (
              <>
                <h2>离开厨房？</h2>
                <p>离开将结束本局。{game.timed ? '挑战仍在计时。' : ''}</p>
                <div className="row">
                  <button onClick={goHome}>离开</button>
                  <button className="green" onClick={() => open(undefined)}>
                    继续包
                  </button>
                </div>
              </>
            )}
            {dialog === 'race' && (
              <>
                <h2>180 秒挑战</h2>
                <p>原味面皮，猪肉白菜馅。每锅三只，出锅才计分。倒计时开始后无法暂停。</p>
                {!user && loginEnabled && <button onClick={login}>登录 GitHub 参加排名</button>}
                {!user && <p>游客练习将记录本机最高分。</p>}
                {info && <p>{info}</p>}
                <div className="row">
                  {user && info && <button onClick={() => begin(true, true)}>游客练习</button>}
                  <button className="chili" disabled={waiting} onClick={() => begin(true)}>
                    <Timer />
                    {waiting ? '连接中…' : '开始挑战'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
