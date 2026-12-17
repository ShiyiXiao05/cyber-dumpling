import {
  at,
  box,
  bowl,
  dough,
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
  if (boil) {
    box(c, 124 + 352 * 0.58, 379, 352 * 0.2, 14, 4, '#91c741')
    box(c, 119 + 352 * progress, 369, 10, 32, 4, '#fffadf', '#944720')
  }
}
function pot(c: Pen, g: Kitchen, skin: number, t: number) {
  const water = linear(c, -90, 85, '#649187', '#a7d4bb', '#def3cc')
  box(c, -215, -26, 430, 56, 24, '#814625', '#643322', 4)
  oval(c, 0, 12, 177, 112, '#734033', '#522819', 3)
  oval(c, 0, 0, 178, 112, '#9e7360', '#633e28', 4)
  oval(c, 0, 0, 160, 98, water, '#ffe2b7', 6)
  for (let i = 0; i < g.dropped; i++) {
    const a = (i * TAU) / 3 + t * 0.00031
    at(c, Math.cos(a) * 88, Math.sin(a) * 52, 0.73, Math.sin(a) * 0.48, () =>
      dumpling(c, skin, -1, g.tray[i].pleats, g.tray[i].tilt, g.tray[i].offsets),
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
export function finished(c: Pen, items: Item[], skin: number) {
  plate(c)
  items.forEach((item, i) => {
    at(c, (i - 1) * 118, i === 1 ? -41 : 3, 0.93, (i - 1) * 0.17, () =>
      dumpling(c, skin, -1, item.pleats, item.tilt, item.offsets),
    )
  })
}
export function draw(canvas: HTMLCanvasElement, g: Kitchen, t: number, recipe: number, skin: number) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 600, 420)
  const held = g.held
  const p = g.pointer
  const wave = Math.sin(t / 265)
  const n = g.step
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
  } else if (n < 5) {
    const y = n === 2 ? 194 : 205
    const folded = n === 4 && p && held === 1
    const bottom = folded ? Math.max(-g.radiusY + 8, Math.min(g.radiusY, p.y - y)) : g.radiusY
    c.save()
    c.beginPath()
    c.rect(0, 0, 600, y + Math.max(0, bottom))
    c.clip()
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
    c.restore()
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
    } else {
      at(c, g.portion!.x, g.portion!.y, 0.62 * g.amount, 0, () => mince(c, recipe))
      if (folded) {
        oval(
          c,
          300,
          y + bottom / 2,
          g.radiusX,
          Math.abs(bottom) / 2,
          linear(c, 60, 320, dough[skin], '#f4d294'),
          '#bc8248',
        )
      }
      target(c, 300, 205 - g.radiusY + 26, 23)
      at(c, 300, folded ? p.y : 205 + g.radiusY - 16 + wave * 5, 1, 0, () => {
        oval(c, 0, 0, 17, 17, '#fff9df', red, 4)
        line(c, 'M0 -33 V-97 M-17 -80 L0 -97 L17 -80', red, 6)
      })
    }
  } else if (n === 5) {
    at(c, 300, 202, 2.4, 0, () => dumpling(c, skin, -1, g.folds, g.tilt, g.offsets))
    for (let i = 0; i < 6; i++) {
      const { x, y } = pleat(i)
      if (!g.folds.includes(i)) target(c, x, y, 22 + wave * 3)
    }
    label(c, 300, 373, '已捏 ' + g.folds.length + ' / 6 道褶')
  } else {
    at(c, 300, 248, 1, 0, () => pot(c, g, skin, t))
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
      label(c, 300, 60, value < 0.58 ? '再煮一会儿…' : value <= 0.78 ? '火候正好，快捞！' : '快出锅！', 32)
      meter(c, value, true)
    }
  }
}
