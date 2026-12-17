import {
  at,
  box,
  bowl,
  dough,
  fill,
  stroke,
  path,
  dumpling,
  fillings,
  line,
  linear,
  mince,
  oval,
  pin,
  plate,
  random,
  TAU,
} from './art'
import { heat, Kitchen, pleat, recipes, type Item } from './game'

type Pen = CanvasRenderingContext2D
const red = '#c44127'
function label(c: Pen, x: number, y: number, text: string, size = 23, color = '#602f15') {
  c.font = 'bold ' + size + 'px sans-serif'
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
function target(c: Pen, x: number, y: number, r: number) {
  c.save()
  c.setLineDash([7, 7])
  oval(c, x, y, r, r, '#fffcdb66', red, 3)
  c.restore()
}
function ingredient(c: Pen, i: number, recipe: number) {
  at(c, 0, 0, 0.47, 0, () => bowl(c, -3))
  const r = random(56)
  const color = [
    [0, 1, 3, 5],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 2, 1, 3],
  ][recipe].map((index) => fillings[recipe][index])
  for (let j = 0; j < 80; j++) {
    const a = r() * TAU,
      d = r() * 39
    at(c, d * Math.cos(a), d * Math.sin(a), 0.8 + r() * 0.5, r() * TAU, () => {
      box(c, -8, -5, 16, 11, 3, color[(i * 2 + (j % 2)) % color.length], '#78321473', 1.4)
    })
  }
}
function spoon(c: Pen, recipe: number, amount: number) {
  box(c, -103, -11, 113, 22, 11, linear(c, -11, 11, '#fbbf78', '#b56a37'), '#863e16', 2)
  oval(c, 0, 0, 51, 43, '#d98f52', '#773b17', 3)
  at(c, 0, 0, 0.4 * amount, 0, () => mince(c, recipe))
}
function meter(c: Pen, progress: number, boil = false) {
  box(c, 120, 375, 360, 22, 11, '#865129')
  box(c, 124, 379, 352 * progress, 14, 7, boil ? '#ffb341' : '#abc34b')
  if (boil && progress === 1) {
    box(c, 124, 379, 352, 14, 7, red)
  } else if (boil) {
    box(c, 124 + 352 * 0.58, 379, 352 * 0.2, 14, 4, '#91c741')
    box(c, 119 + 352 * progress, 369, 10, 32, 4, '#fffadf', '#944720')
  }
}
function cooked(c: Pen, item: Item, skin: number, recipe: number, burst: boolean) {
  c.save()
  if (burst) c.scale(1.03, 0.77)
  dumpling(c, skin, -1, item.pleats, item.tilt, item.offsets)
  if (burst) {
    const tear = new Path2D(
      'M-34 -14 L-15 -7 L-5 -19 L6 -6 L27 -13 L22 3 L38 12 L14 14 L4 26 L-10 14 L-31 16 L-23 3 Z',
    )
    c.save()
    c.clip(tear)
    at(c, 0, 0, 0.48, 0, () => mince(c, recipe))
    c.restore()
    c.strokeStyle = '#96562e'
    c.lineWidth = 2
    c.stroke(tear)
    path(c, 'M-34 -14 L-11 -21 L-15 -7 Z M6 -6 L21 -24 L27 -13 Z', dough[skin], '#ad7444', 1.6)
    for (let j = 0; j < 7; j++)
      at(c, 30 + j * 6, 18 + Math.sin(j * 2) * 10 + j * 5, 1, j, () => {
        box(c, -5, -4, 11, 9, 3, fillings[recipe][j % 4], '#90522a', 1)
      })
  }
  c.restore()
}
function pot(c: Pen, g: Kitchen, skin: number, recipe: number, t: number) {
  const burst = g.step === 7 && heat(t - g.boiledAt) === 1
  const water = linear(c, -90, 85, '#649187', '#a7d4bb', '#def3cc')
  box(c, -215, -26, 430, 56, 24, '#814625', '#643322', 4)
  oval(c, 0, 12, 177, 112, '#734033', '#522819', 3)
  oval(c, 0, 0, 178, 112, '#9e7360', '#633e28', 4)
  oval(c, 0, 0, 160, 98, water, '#ffe2b7', 6)
  for (let i = 0; i < g.dropped; i++) {
    const a = (i * TAU) / 3 + t * 0.00031
    at(c, Math.cos(a) * 88, Math.sin(a) * 52, 0.73, Math.sin(a) * 0.48, () =>
      cooked(c, g.tray[i], skin, recipe, burst),
    )
  }
  for (let i = 0; i < 34; i++) {
    const u = (t * 0.0009 + i * 0.157) % 1
    oval(
      c,
      Math.sin(i * 5) * 119,
      Math.cos(i * 4) * 60 - 20 * u,
      3 + 6 * u,
      2 + 6 * u,
      '#f9ffff4d',
      '#fffffdbf',
      1,
    )
  }
}
export function finished(c: Pen, items: Item[], skin: number, recipe: number, burst: boolean) {
  plate(c)
  items.forEach((item, i) => {
    at(c, (i - 1) * 118, i === 1 ? -41 : 3, 0.93, (i - 1) * 0.17, () => cooked(c, item, skin, recipe, burst))
  })
}
// Move a single curved edge over the filling. The two corners stay joined to
// the back sheet while the center lifts, so no straight cut appears mid-fold.
export class FoldMotion {
  progress = 0
  previous = 0
  settledAt: number | null = null
  update(g: Kitchen, t: number) {
    const dt = Math.min(50, Math.max(0, t - this.previous))
    this.previous = t
    if (g.step !== 4 && g.step !== 5) {
      this.progress = 0
      this.settledAt = null
      return
    }
    const dragging = g.held === 1 && g.pointer
    const travel = 2 * g.radiusY - 32
    const target =
      g.step === 5
        ? 1
        : dragging
          ? Math.max(0, Math.min(0.98, (205 + g.radiusY - 16 - dragging.y) / travel))
          : 0
    this.progress += (target - this.progress) * (1 - Math.exp(-dt / (dragging ? 40 : 79)))
    if (g.step === 4) this.settledAt = null
    if (g.step === 5 && this.settledAt === null) this.settledAt = t
  }
}
function folding(c: Pen, g: Kitchen, motion: FoldMotion, t: number, skin: number, recipe: number) {
  const progress = motion.progress
  const angle = progress * Math.PI
  const lift = Math.sin(angle)
  const closed = motion.settledAt === null ? 0 : Math.min(1, (t - motion.settledAt) / 315)
  const settle = closed * closed * (3 - 2 * closed)
  const press = Math.sin(settle * Math.PI)
  const rx = g.radiusX + (192 - g.radiusX) * settle + 5 * press
  const ry = g.radiusY + (129 - g.radiusY) * settle
  const top = 205 - ry
  const hinge = 205 + 30 * settle
  const depth = 205 + g.radiusY * (1 - progress) ** 2 + 78 * progress + 21 * settle - 9 * press
  const edge = 205 + g.radiusY * Math.cos(angle) * (1 - settle) - 129 * settle
  const belly = Math.max(depth, edge + lift * 17)
  const drift = g.held === 1 && g.pointer ? Math.max(-28, Math.min(28, (g.pointer.x - 300) * 0.2)) * lift : 0
  const dark = ['#b77841', '#7d943e', '#c2782a'][skin]
  const shade = ['#ecc183', '#94b353', '#e99d37'][skin]
  const base = dough[skin]
  function rim(mid: number, lean = 0) {
    c.beginPath()
    c.moveTo(-rx, hinge)
    c.bezierCurveTo(-rx, hinge + (mid - hinge) * 0.46, lean - rx * 0.54, mid, lean, mid)
    c.bezierCurveTo(lean + rx * 0.54, mid, rx, hinge + (mid - hinge) * 0.46, rx, hinge)
  }
  function close() {
    c.bezierCurveTo(rx, hinge + (belly - hinge) * 0.72, rx * 0.42, belly, 0, belly)
    c.bezierCurveTo(-rx * 0.42, belly, -rx, hinge + (belly - hinge) * 0.72, -rx, hinge)
    c.closePath()
  }
  c.save()
  c.translate(300, 0)
  c.save()
  c.translate(0, 7)
  rim(top)
  close()
  fill(c, '#aa602562')
  c.restore()
  rim(top)
  close()
  fill(c, linear(c, top, belly, '#fffbe5', base, base, shade), dark, 3)
  c.save()
  c.clip()
  const portion = g.portion!
  const x = (portion.x - 300) * (1 - progress * 0.62)
  const y = portion.y + (172 - portion.y) * progress
  at(c, x, y, 0.62 * g.amount, 0, () => {
    c.scale(1 + progress * 0.24, 1 - progress * 0.32)
    oval(c, 0, 6, 99, 95, '#804b1e2b')
    mince(c, recipe)
  })
  c.restore()
  if (progress > 0.008) {
    const rimY = Math.min(edge, belly - 1)
    c.save()
    c.translate(0, -8 * lift)
    rim(rimY, drift)
    close()
    fill(c, 'rgba(122,69,25,' + 0.23 * lift + ')')
    c.restore()
    rim(rimY, drift)
    close()
    fill(c, linear(c, rimY, belly, base, '#fff9df', base, base, shade), dark, 3)
    c.save()
    c.clip()
    c.translate(0, 5 + 5 * lift)
    rim(rimY, drift)
    stroke(c, '#fffee6', 5)
    c.restore()
    if (progress > 0.35) {
      c.globalAlpha = Math.min(1, (progress - 0.35) * 2)
      const highlight = belly - (belly - rimY) * 0.62
      line(c, `M${-rx * 0.67} ${highlight + 17} q12 -20 32 -25`, '#fffff1', 8)
      oval(c, -rx * 0.67 + 46, highlight - 12, 5, 4, '#fffef0')
    }
  }
  if (g.step === 4 && progress < 0.84) {
    c.globalAlpha = Math.max(0, 1 - progress * 4)
    target(c, 0, top + 20, 21)
    at(c, drift, edge - 15 + Math.sin(t / 265) * 4, 1, 0, () => {
      oval(c, 0, 0, 15, 15, '#fff9df', red, 3)
      line(c, 'M0 -26 V-66 M-14 -52 L0 -66 L14 -52', red, 5)
    })
  }
  c.restore()
}
export function draw(
  canvas: HTMLCanvasElement,
  g: Kitchen,
  t: number,
  recipe: number,
  skin: number,
  motion: FoldMotion,
) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 600, 420)
  const held = g.held
  const p = g.pointer
  const wave = Math.sin(t / 265)
  const n = g.step
  motion.update(g, t)
  if (n < 2) {
    at(c, 300, 219, 1.12, 0, () => bowl(c, n === 1 ? recipe : -3, g.progress))
    if (n === 0) {
      for (const i of [0, 1]) {
        const name = recipes[recipe].slice(i * 2, i * 2 + 2)
        const x = 86 + 428 * i
        if (g.ingredients[i]) at(c, 265 + i * 70, 220, 0.92, 0, () => ingredient(c, i, recipe))
        else {
          at(c, p && held === i ? p.x : x, p && held === i ? p.y : 108 + wave * 4, 1, 0, () =>
            ingredient(c, i, recipe),
          )
          label(c, x, 194, name)
        }
      }
      if (!g.ingredients.some(Boolean)) target(c, 300, 220, 56 + wave * 4)
    } else {
      meter(c, g.progress)
      const a = t * 0.003
      c.beginPath()
      c.arc(300, 219, 79, a, a + 4.2)
      c.strokeStyle = '#fffdea'
      c.lineWidth = 7
      c.stroke()
      at(c, 300, 219, 1, a + 4.2, () => line(c, 'M65 -12 L79 3 L93 -12', '#fffdea', 7))
    }
  } else if (n < 4) {
    const y = n === 2 ? 194 : 205
    oval(c, 300, y + 6, g.radiusX, g.radiusY, '#b87c40aa')
    oval(
      c,
      300,
      y,
      g.radiusX,
      g.radiusY,
      linear(c, 45, 355, '#fffbe4', dough[skin], dough[skin]),
      '#bb803e',
      3,
    )
    if (n === 2) {
      at(
        c,
        p && held === 1 ? p.x : 300 + wave * 42,
        p && held === 1 ? p.y : 193,
        0.8,
        g.horizontal > g.vertical ? 0 : Math.PI / 2,
        () => pin(c),
      )
      if (g.ready) {
        box(c, 175, 351, 250, 57, 27, '#507534', '#385328')
        label(c, 300, 380, '放 馅  →', 26, '#fffee2')
      } else {
        label(
          c,
          300,
          391,
          '左右擀 ' +
            Math.min(100, Math.round(g.horizontal / 5)) +
            '%   ·   上下擀 ' +
            Math.min(100, Math.round(g.vertical / 5)) +
            '%',
          22,
        )
      }
    } else if (n === 3) {
      target(c, 300, y, 51 + wave * 5)
      for (let i = 0; i < 3; i++) {
        const selected = g.amount === [0.7, 1, 1.3][i]
        const top = 95 + i * 73
        box(c, 466, top, 119, 60, 25, selected ? '#597837' : '#ffedc8', '#815020', 2)
        label(c, 526, top + 30, ['少馅', '适中', '多馅'][i], 23, selected ? '#fffde1' : '#673019')
      }
      at(c, p && held === 1 ? p.x : 77, p && held === 1 ? p.y : 232, 1, -1.14, () =>
        spoon(c, recipe, g.amount),
      )
    }
  } else if (n === 4 || (n === 5 && g.folds.length === 0 && t - motion.settledAt! < 315)) {
    folding(c, g, motion, t, skin, recipe)
  } else if (n === 5) {
    at(c, 300, 202, 2.4, 0, () => dumpling(c, skin, -1, g.folds, g.tilt, g.offsets))
    for (let i = 0; i < 6; i++) {
      const { x, y } = pleat(i)
      if (!g.folds.includes(i)) target(c, x, y, 22 + wave * 3)
    }
    label(c, 300, 373, '已捏 ' + g.folds.length + ' / 6 道褶')
  } else {
    at(c, 300, 248, 1, 0, () => pot(c, g, skin, recipe, t))
    if (n === 6) {
      for (let i = g.dropped; i < 3; i++) {
        const active = i === g.dropped
        const dragging = active && p && held === 1
        const x = 135 + 165 * i
        at(c, dragging ? p.x : x, dragging ? p.y : 71 + (active ? wave * 7 : 0), 0.92, 0, () =>
          dumpling(c, skin, -1, g.tray[i].pleats, g.tray[i].tilt, g.tray[i].offsets),
        )
        if (active && !dragging) line(c, `M${x} 122 v28 l-9 -9 m9 9 l9 -9`, red, 5)
      }
    } else {
      const value = heat(t - g.boiledAt)
      if (value === 1) label(c, 300, 60, '煮烂了！', 42, red)
      else
        label(c, 300, 60, value < 0.58 ? '再煮一会儿…' : value <= 0.78 ? '火候正好，快捞！' : '快出锅！', 32)
      meter(c, value, true)
    }
  }
}
