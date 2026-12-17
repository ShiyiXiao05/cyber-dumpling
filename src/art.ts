type Paint = string | CanvasGradient
type Pen = CanvasRenderingContext2D
export const TAU = Math.PI * 2
const ink = '#74391f'
const blue = '#416586'
export const dough = ['#fff4d5', '#d5eca0', '#ffda74']
export const fillings = [
  ['#de8062', '#f1ab89', '#f9c69c', '#91ad48', '#ef906e', '#7d9b3c', '#fff4b8'],
  ['#719635', '#9cb939', '#f9ce55', '#ffe077', '#5a8629'],
  ['#fcab77', '#ef834e', '#ffcf45', '#fdf386', '#cb6838'],
  ['#846247', '#adc35a', '#947254', '#587a37', '#d9e38a'],
]
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function at(c: Pen, x: number, y: number, s: number, angle: number, draw: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(s, s)
  draw()
  c.restore()
}
export function fill(c: Pen, color: Paint, line?: string, width = 2) {
  c.fillStyle = color
  c.fill()
  if (line) stroke(c, line, width)
}
export function stroke(c: Pen, line: Paint, width = 2) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.strokeStyle = line
  c.lineWidth = width
  c.stroke()
}
export function oval(
  c: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: Paint,
  line?: string,
  w = 2,
  angle = 0,
) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  fill(c, color, line, w)
}
export function box(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  paint: Paint,
  line?: string,
  lw = 2,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  fill(c, paint, line, lw)
}
export function linear(c: Pen, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export function path(c: Pen, d: string, color: Paint, line?: string, lw = 2) {
  const shape = new Path2D(d)
  c.fillStyle = color
  c.fill(shape)
  if (line) {
    c.lineWidth = lw
    c.lineJoin = 'round'
    c.strokeStyle = line
    c.stroke(shape)
  }
}
export function line(c: Pen, d: string, color: Paint, w: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.stroke(new Path2D(d))
}
function shadow(c: Pen, size = 16) {
  const scale = c.getTransform()
  const factor = Math.hypot(scale.a, scale.b)
  c.shadowBlur = size * factor
  c.shadowOffsetX = 4 * factor
  c.shadowOffsetY = size * 0.72 * factor
  c.shadowColor = '#5d240977'
}
function clear(c: Pen) {
  c.shadowColor = 'transparent'
}
function grain(c: Pen, w: number, h: number, seed: number, light = false) {
  const r = random(seed)
  for (let i = 0; i < h * 0.62; i++) {
    const x = r() * (w + 350) - 240,
      y = r() * h,
      len = 30 + r() * 410,
      bend = r() * 17 - 8
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + len * 0.24, y + bend, x + len * 0.58, y - bend, x + len, y + 1)
    c.globalAlpha = r() * (light ? 0.09 : 0.16)
    stroke(c, r() > 0.5 ? '#ffffda' : '#883505', 0.65 + r() ** 4 * 6)
  }
  c.globalAlpha = 1
  for (let i = 0; i < (w * h) / 65000; i++) {
    const x = r() * w,
      y = r() * h
    for (let j = 0; j < 4; j++) oval(c, x, y, 8 + j * 12, 1 + j * 3, '#a9561011', '#9235001e', 1.6)
  }
}
function flour(c: Pen, x: number, y: number, scale: number) {
  const r = random(55)
  at(c, x, y, scale, 0, () => {
    for (let i = 0; i < 1800; i++) {
      const a = r() * TAU,
        dist = r() ** 0.64
      oval(
        c,
        Math.cos(a) * dist * 134,
        Math.sin(a) * dist * 92,
        0.3 + r() ** 4 * 3,
        0.35 + r() ** 4 * 2,
        r() > 0.55 ? '#fffce7a1' : '#fffce743',
      )
    }
  })
}
export function plate(c: Pen, scale = 1) {
  shadow(c)
  oval(c, 0, 7, 215, 87, '#b0a487', '#734428', 3)
  clear(c)
  oval(c, 0, 0, 216, 87, linear(c, -76, 78, '#dfdeca', '#fffced', '#fffae9', '#d7d6bc'), '#795735', 3)
  oval(c, 0, 0, 210, 82, 'transparent', blue, 4)
  oval(c, 0, 0, 201, 76, 'transparent', blue, 1.6)
  oval(c, 0, 0, 166, 61, linear(c, -70, 60, '#a7b7af', '#ebe6cc', '#fffde6'), blue, 2.5)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    at(
      c,
      185 * Math.cos(a),
      69 * Math.sin(a),
      scale,
      Math.atan2(69 * Math.cos(a), -185 * Math.sin(a)),
      () => {
        oval(c, 0, 0, 3, 2.6, blue)
        oval(c, -8, -1, 4.6, 1.9, blue, undefined, 0, 0.32)
        oval(c, 8, -1, 4.6, 1.9, blue, undefined, 0, -0.32)
      },
    )
  }
  line(c, 'M-135 55 Q-61 80 13 77', '#fffffa', 3)
}
export function dumpling(
  c: Pen,
  skin = 0,
  face = -1,
  pleats = [0, 1, 2, 3, 4, 5],
  tilt = 0,
  offsets: number[] = [],
) {
  const base = dough[skin]
  const shade = ['#eab777', '#95b754', '#e99630'][skin]
  const edge = ['#ad6336', '#697c28', '#be672d'][skin]
  const dark = '#5d301c'
  oval(c, 0, 35, 74, 13, '#82420d33')
  oval(c, 1, 36, 66, 9, '#7d361633')
  c.save()
  c.transform(1, 0, tilt, 1, 0, 0)
  // The pinched rim and belly share one silhouette. Each crease tapers into the skin.
  const ridge = (angle: number) => ({ x: 80 * Math.sin(angle), y: 14 - 69 * Math.cos(angle) })
  c.beginPath()
  c.moveTo(-80, 14)
  const gap = 2.24 / 5
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * gap
    const left = ridge(a - gap / 2),
      right = ridge(a + gap / 2),
      mid = ridge(a)
    const depth = pleats.includes(i) ? 5 : 0
    c.lineTo(left.x, left.y)
    c.bezierCurveTo(
      left.x + (mid.x - left.x) * 0.38,
      left.y + (mid.y - left.y) * 0.7 - depth,
      mid.x + (right.x - mid.x) * 0.55,
      mid.y + (right.y - mid.y) * 0.12 - depth,
      right.x,
      right.y,
    )
  }
  c.lineTo(80, 14)
  c.bezierCurveTo(79, 39, 33, 43, 0, 43)
  c.bezierCurveTo(-36, 43, -77, 37, -80, 14)
  c.closePath()
  fill(c, linear(c, -58, 44, '#fffce6', base, base, base, shade), edge, 3)
  line(c, 'M-67 23 Q-39 46 43 35', '#fff1bd99', 4)
  c.save()
  c.clip(new Path2D('M-80 14 Q-40 -65 0 -59 Q53 -55 80 14 L80 43 H-80Z'))
  for (const i of pleats) {
    const a = (i - 2.5) * gap + (offsets[i] ?? 0) * 0.11
    const start = ridge(a - 0.1)
    const length = 25 + Math.cos(a) * 8 + (offsets[i] ?? 0) * 7
    at(c, start.x, start.y, 1, a * 0.62 - 0.3, () => {
      const shadow = linear(c, 0, length, shade, shade + '99', shade + '00')
      path(c, `M-5 0 Q8 3 2 ${length} Q12 7 6 0 Z`, shadow)
      line(
        c,
        `M-4 1 Q6 4 2 ${length * 0.82}`,
        linear(c, 1, length * 0.86, edge, edge + '85', edge + '00'),
        1.9,
      )
      line(c, `M-8 4 Q0 7 -3 ${length * 0.82}`, linear(c, 0, length, '#fffef6', '#fffef600'), 3.6)
    })
  }
  c.restore()
  line(c, 'M-52 4 Q-47 -7 -38 -10', '#fffdf5', 5)
  oval(c, -32, -13, 3, 2, '#fffdf2')
  c.restore()
  if (face < 0) return
  for (const side of [-1, 1]) {
    oval(c, side * 36, 17, 10, 5, '#ff9a80aa')
    for (let i = -1; i < 2; i++) line(c, `M${side * 36 + i * 4} 15 l-1 3`, '#e37859', 1.5)
    at(c, side * 25, 7, 1, 0, () => {
      if (face === 1 || (face === 2 && side === 1)) line(c, 'M-6 2 Q0 -7 6 2', dark, 4)
      else {
        oval(c, 0, 0, 4.5, 6.1, dark)
        oval(c, -1.4, -2, 1.4, 1.7, 'white')
      }
    })
  }
  if (face === 1) path(c, 'M-8 10 Q0 12 8 10 Q7 24 0 24 Q-7 23 -8 10Z', '#b65740', dark, 2.8)
  else if (face === 0) line(c, 'M-7 12 Q0 21 7 12', dark, 3.3)
  else line(c, 'M-9 12 Q-5 19 0 13 Q5 19 9 12', dark, 3.1)
}
export function mince(c: Pen, recipe: number, amount = 1, progress = 1) {
  const r = random(397)
  const colors = fillings[recipe]
  const count = 380 * amount
  oval(c, 0, 0, 88, 86, colors[0], '#91521c', 2)
  for (let i = 0; i < count; i++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * 85
    const x = Math.sin(a) * d,
      y = Math.cos(a) * d
    const pick = Math.floor((((1 - progress) * (x + 90)) / 180 + progress * r()) * colors.length)
    at(c, x, y, 0.7 + r() * 0.65, r() * TAU, () => {
      box(c, -8, -6, 17, 12, pick === 3 ? 2 : 5, colors[pick], '#934b2866', 1.6)
      line(c, 'M-5 -3 h5', '#fff9df70', 2)
    })
  }
}
export function bowl(c: Pen, kind: number, progress = 1) {
  shadow(c)
  oval(c, 0, 6, 128, 128, '#af9d79', ink, 3)
  clear(c)
  const g = c.createRadialGradient(18, 28, 44, 0, 0, 126)
  g.addColorStop(0, '#f8efd7')
  g.addColorStop(0.85, '#a9b3ae')
  g.addColorStop(0.95, '#fffde4')
  oval(c, 0, 0, 128, 128, g, ink, 3)
  oval(c, 0, 0, 123, 123, 'transparent', blue, 4)
  oval(c, 0, 0, 111, 111, 'transparent', blue, 2)
  for (let i = 0; i < 36; i++) {
    at(c, 0, 0, 1, (i * TAU) / 36, () => {
      oval(c, 0, 117, 6, 2.8, blue, undefined, 1, i % 2 ? 0.4 : -0.4)
    })
  }
  if (kind >= 0) mince(c, kind, 1, progress)
  else if (kind === -1) {
    oval(c, 0, 0, 101, 100, '#fff8df')
    flour(c, 0, 0, 0.76)
    const r = random(32)
    for (let i = 0; i < 120; i++) {
      const a = r() * TAU,
        d = r() * 94
      oval(c, d * Math.cos(a), d * Math.sin(a), r() * 6, r() * 4, '#d1ab7233')
    }
    line(c, 'M-50 -8 Q-6 -80 48 -19 M-35 58 Q31 78 66 12', '#d5b07a66', 5)
  } else if (kind === -2) {
    oval(c, 0, 0, 105, 105, '#9e391b')
    oval(c, 0, 0, 99, 99, '#4e2018')
    const r = random(853)
    for (let i = 0; i < 70; i++) {
      const a = r() * TAU,
        d = r() * 95
      oval(
        c,
        d * Math.cos(a),
        d * Math.sin(a),
        r() * 8,
        r() * 5,
        i % 3 ? '#de4624' : '#ffcb6e',
        undefined,
        1,
        a,
      )
    }
    line(c, 'M-81 -32 Q-74 -59 -38 -78', '#ffdea7', 7)
  }
}
export function pin(c: Pen) {
  shadow(c)
  box(c, -193, -14, 386, 28, 12, linear(c, -14, 14, '#9c5127', '#f5bb69', '#a85228'), ink, 3)
  clear(c)
  box(c, -144, -34, 288, 68, 12, linear(c, -34, 34, '#d38a48', '#ffdc96', '#e9a458', '#b65f2d'), ink, 3)
  c.save()
  c.clip()
  c.translate(-144, -34)
  grain(c, 288, 68, 63)
  c.restore()
  line(c, 'M-131 -23 H125', '#ffebb7aa', 4)
  for (const x of [-134, 134]) line(c, `M${x} -30 v60`, '#ae602c', 2)
}
function scallion(c: Pen) {
  shadow(c, 8)
  path(
    c,
    'M-210 -8 L-13 -14 Q41 -15 96 -8 Q150 -12 177 -14 Q197 -2 176 11 L-8 14 L-209 8Z',
    linear(c, -14, 14, '#497731', '#a1bf4f', '#609236', '#365521'),
    '#485627',
  )
  clear(c)
  path(
    c,
    'M-8 -13 Q120 0 185 -15 C209 -6 203 15 185 15 L-20 12 Q18 6 -8 -13',
    linear(c, -12, 14, '#dbe9a1', '#fffedc', '#c2ce74'),
    '#788139',
  )
  line(c, 'M-204 -1 L-47 -6', '#d9eb77', 3)
  for (let i = -2; i < 3; i++) line(c, `M196 ${i * 4} q15 ${-i} 25 ${i * 7}`, '#fff0be', 2)
}
function chili(c: Pen) {
  shadow(c, 6)
  path(
    c,
    'M-66 24 C12 27 10 -31 55 -14 Q81 3 43 18 Q5 43 -66 24Z',
    linear(c, -17, 27, '#ff7f37', '#dc301f', '#ac2117'),
    '#802615',
    2.6,
  )
  clear(c)
  path(c, 'M40 -14 Q62 -11 75 -37 L83 -35 Q66 -15 66 4 L50 -1 L51 -9Z', '#82902f', '#48521e')
  line(c, 'M5 10 Q23 -5 32 -5', '#ffac66', 4)
}
function garlic(c: Pen) {
  shadow(c, 9)
  path(
    c,
    'M-3 -46 Q6 -29 24 -20 C57 -8 37 33 17 31 Q0 42 -17 32 C-45 34 -58 -14 -23 -22 Q-10 -25 -11 -44Z',
    linear(c, -31, 36, '#dfae8f', '#fffae2', '#fff6da', '#d5a181'),
    ink,
  )
  clear(c)
  line(c, 'M-9 -28 Q-34 1 -16 30 M1 -26 Q32 -3 15 27', '#c19379', 2.5)
  line(c, 'M-4 -13 Q-14 7 -6 16', 'white', 4)
}
function towel(c: Pen) {
  shadow(c)
  box(c, -200, -145, 400, 290, 15, '#fce8c8', '#a35e3d')
  clear(c)
  for (let x = -185; x < 200; x += 28) box(c, x, -145, 13, 290, 1, '#cc412b7a')
  for (let y = -139; y < 145; y += 28) box(c, -200, y, 400, 13, 1, '#cc412b7a')
  box(c, -197, -142, 394, 284, 12, 'transparent', '#fff4d686', 4)
}
export function sparkle(c: Pen, x: number, y: number, s: number) {
  at(c, x, y, s, 0, () =>
    path(c, 'M0 -22 Q3 -2 16 0 Q3 2 0 22 Q-3 2 -16 0 Q-3 -2 0 -22', '#ffcf42', '#bf661f', 2),
  )
}
function table(c: Pen, w: number, h: number) {
  const r = random(727)
  for (let y = -52; y < h; y += 142) {
    box(
      c,
      0,
      y,
      w,
      142,
      0,
      linear(c, y, y + 142, '#cc8549', r() > 0.5 ? '#eaa463' : '#e09554', '#dc8d49', '#c7773a'),
      '#a3522a',
      2,
    )
    c.save()
    c.clip()
    c.translate(0, y)
    grain(c, w, 142, r() * 50000)
    line(c, `M0 3 H${w}`, '#ffe4a555', 3)
    c.restore()
  }
  const v = c.createRadialGradient(w / 2, h / 2, h * 0.15, w / 2, h / 2, Math.max(w, h) * 0.65)
  v.addColorStop(0, '#ffe8ae4d')
  v.addColorStop(1, '#85320d47')
  c.fillStyle = v
  c.fillRect(0, 0, w, h)
}
function board(c: Pen, w: number, h: number) {
  shadow(c, 29)
  box(
    c,
    -w / 2,
    -h / 2 + 15,
    w,
    h,
    58,
    linear(c, -h / 2, h / 2, '#a8582b', '#bc662f', '#9d5126'),
    '#81441f',
    4,
  )
  clear(c)
  box(c, -w / 2, -h / 2, w, h, 58, linear(c, -h / 2, h / 2, '#ffe0a2', '#ffe6b5', '#f6cb87'), '#934c25', 3)
  c.save()
  c.clip()
  c.translate(-w / 2, -h / 2)
  grain(c, w, h, 941, true)
  for (let i = 0; i < 8; i++) box(c, (i * w) / 8, 0, w / 16, h, 0, '#ffd99929')
  c.restore()
  box(c, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 52, 'transparent', '#fff2c084', 6)
  box(c, -w / 2 + 22, -h / 2 + 23, w - 44, h - 44, 40, 'transparent', '#ffebaf', 5)
  box(c, -w / 2 + 22, -h / 2 + 20, w - 44, h - 44, 40, 'transparent', '#cc853f98', 4)
  flour(c, -w * 0.28, -h * 0.14, 0.76)
  flour(c, w * 0.27, h * 0.026, 0.88)
  flour(c, -w * 0.36, h * 0.36, 0.43)
}
function sprinkle(c: Pen, x: number, y: number) {
  const r = random(88)
  for (let i = 0; i < 14; i++) {
    at(c, x + r() * 154 - 77, y + r() * 114 - 57, 0.58 + r() * 0.44, r() * TAU, () => {
      if (i % 3 === 0) oval(c, 0, 0, 5, 4, '#46211a', '#7a4726')
      else {
        oval(c, 0, 2, 10, 7, '#628325', '#505521', 1.4)
        oval(c, 0, -1, 10, 6, '#accc62', '#557121', 1.4)
        oval(c, 0, -1, 6, 3, '#60882c')
      }
    })
  }
}
export function backdrop(canvas: HTMLCanvasElement, home: boolean) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const dpr = Math.min(devicePixelRatio, 2, 2400 / w)
  canvas.width = w * dpr
  canvas.height = h * dpr
  const c = canvas.getContext('2d')!
  const mobile = w / h < 0.93
  const s = mobile ? Math.min(w / 680, h / 1020) : Math.min(w / 1170, h / 874)
  const width = w / s,
    height = h / s
  c.scale(dpr * s, dpr * s)
  table(c, width, height)
  c.translate(width / 2, height / 2 + 25)
  const dx = mobile ? 350 : Math.min(710, width * 0.43),
    dy = mobile ? Math.max(480, height * 0.38) : height * 0.397
  at(c, -dx - 47, -dy, 1, 0.57, scallions)
  function scallions() {
    for (let i = 0; i < 3; i++) at(c, 0, 26 * i, 1, -0.13 * i, () => scallion(c))
  }
  at(c, dx + 51, -dy, 1.15, 0.35, () => towel(c))
  flour(c, dx - 18, -dy + 180, 1.18)
  at(c, dx - 6, -dy + 77, 1.13, 0, () => bowl(c, -1))
  at(c, dx - 39, 98, 1.21, -1.07, () => pin(c))
  at(c, -dx + 8, -38, 1.24, -0.28, () => {
    bowl(c, 0)
    for (let i = 0; i < 2; i++)
      at(c, -113 + i * 21, -99, 1, 0.89 + i * 0.07, () => {
        shadow(c, 5)
        box(c, -165, -5, 320, 10, 4, linear(c, -5, 5, '#71331a', '#bc6635', '#532517'), '#632e17', 1.5)
        clear(c)
        for (let j = 0; j < 3; j++) box(c, -146 + j * 6, -5, 2, 10, 1, '#f1c369')
      })
  })
  at(c, -dx - 64, dy + 46, 1, 0.3, () => towel(c))
  at(c, -dx + 80, dy - 23, 0.81, 0, () => bowl(c, -2))
  at(c, dx + 13, dy - 40, 1.3, -0.37, () => garlic(c))
  at(c, dx - 103, dy - 4, 1.22, -0.76, () => chili(c))
  at(c, dx + 64, dy + 25, 0.98, 0.25, () => chili(c))
  at(c, -dx + 179, -dy + 36, 0.94, 0.56, () => chili(c))
  sprinkle(c, -dx + 121, 158)
  sprinkle(c, dx - 130, -dy + 185)
  board(c, mobile ? 630 : 790, mobile ? 820 : 718)
  if (home) {
    at(c, 0, mobile ? 2 : 6, 1.1, 0, () => {
      plate(c)
      at(c, -116, -10, 0.94, -0.21, () => dumpling(c, 0, 0))
      at(c, 116, -10, 0.94, 0.2, () => dumpling(c, 0, 2))
      at(c, 0, -35, 1.175, 0, () => dumpling(c, 0, 1))
      sparkle(c, -191, -86, 0.74)
      sparkle(c, -166, -104, 0.39)
      sparkle(c, 182, -86, 0.96)
      sparkle(c, 209, -56, 0.43)
    })
  }
  // A fine stippled paper texture ties together the painted surfaces.
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height)
  const noise = random(1343)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const amount = (noise() - 0.5) * 13
    for (let k = 0; k < 3; k++) pixels.data[i + k] += amount
  }
  c.putImageData(pixels, 0, 0)
  return { s, mobile }
}
