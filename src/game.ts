export const recipes = ['猪肉白菜', '韭菜鸡蛋', '鲜虾玉米', '香菇青菜']
export const skins = ['原味', '菠菜', '南瓜']
export const duration = 180000
export const stages = ['配料', '调馅', '擀皮', '放馅', '对折', '捏褶', '下锅', '捞出'] as const
export type Action = [number, 'down' | 'move' | 'up', number, number]
export type Point = { x: number; y: number }
export type Item = { pleats: number[]; tilt: number; score: number; offsets: number[] }
export function distance(p: Point, x: number, y: number) {
  return Math.hypot(p.x - x, p.y - y)
}
export function pleat(i: number) {
  const a = -1.12 + i * 0.448
  return { x: 300 + 168 * Math.sin(a), y: 240 - 149 * Math.cos(a) }
}
export function heat(elapsed: number) {
  return Math.max(0, Math.min(1, elapsed / 5500))
}
const clamp = (x: number) => Math.max(0, Math.min(1, x))
export class Kitchen {
  step = 0
  pointer: Point | null = null
  held = -1
  ingredients = [false, false]
  stir = 0
  horizontal = 0
  vertical = 0
  amount = 1
  portion: Point | null = null
  folds: number[] = []
  tray: Item[] = []
  dropped = 0
  boiledAt = 0
  lastPot: Item[] = []
  scores: number[] = []
  pots = 0
  simmer = 0
  offsets: number[] = []
  timed: boolean
  constructor(timed: boolean) {
    this.timed = timed
  }
  get score() {
    return this.scores.reduce((a, b) => a + b, 0)
  }
  get average() {
    return this.scores.length ? this.score / this.scores.length : 0
  }
  get radiusX() {
    return 66 + Math.min(99, this.horizontal / 6)
  }
  get radiusY() {
    return 66 + Math.min(99, this.vertical / 6)
  }
  get ready() {
    return this.radiusX + this.radiusY >= 257 && Math.min(this.radiusX, this.radiusY) >= 100
  }
  get tilt() {
    return (this.radiusX - this.radiusY) / 200 + (this.portion ? this.portion.x - 300 : 0) / 600
  }
  get progress() {
    return Math.min(1, this.stir / (4 * Math.PI))
  }
  get tip() {
    return [
      '把两种食材分别拖进碗里',
      '在碗里画圈，把馅料搅匀',
      this.ready
        ? '满意了就点下方「放馅」'
        : this.radiusX - this.radiusY > 24
          ? '上下擀，让皮更圆'
          : this.radiusY - this.radiusX > 24
            ? '左右擀，让皮更圆'
            : '按住面团，左右、上下来回擀',
      '选好分量，把勺里的馅拖到面皮中央',
      '按住面皮下沿，向上拖到上沿',
      '点按或滑过虚线圆圈，捏出六道褶',
      '从左往右，把饺子依次拖入锅中',
      '指针进入绿色区域时，点一下锅捞出',
    ][this.step]
  }
  resetSkin() {
    this.horizontal = 0
    this.vertical = 0
    this.portion = null
    this.amount = 1
    this.folds = []
    this.offsets = []
    this.step = 2
  }
  wrap() {
    const round = clamp(1 - Math.abs(this.radiusX - this.radiusY) / 85)
    const size = clamp(1 - Math.abs(this.horizontal + this.vertical - 1010) / 1050)
    const filling = clamp(1 - distance(this.portion!, 300, 205) / 110 - Math.abs(this.amount - 1) * 0.8)
    const seam = this.offsets.reduce((sum, value) => sum + 5 - 2 * Math.abs(value), 0)
    const score = Math.round(10 * this.progress + 10 * round + 10 * size + 20 * filling + seam)
    this.tray.push({ score, pleats: this.folds, tilt: this.tilt, offsets: this.offsets })
    this.resetSkin()
    if (this.tray.length === 3) this.step = 6
  }
  serve(t: number) {
    this.simmer = heat(t - this.boiledAt)
    const cooking =
      this.simmer === 1 ? 0 : Math.round(20 * clamp(1 - Math.max(0, Math.abs(this.simmer - 0.68) - 0.1) * 3))
    this.lastPot = this.tray.map((item) => ({ ...item, score: item.score + cooking }))
    this.scores.push(...this.lastPot.map((item) => item.score))
    this.pots++
    this.tray = []
    this.dropped = 0
    this.ingredients = [false, false]
    this.stir = 0
    this.step = 0
  }
  apply([t, kind, x, y]: Action) {
    const p = { x, y }
    const prev = this.pointer
    const down = kind === 'down',
      end = kind === 'up'
    if (down) {
      this.held = -1
      if (this.step === 0)
        this.held = [0, 1].find((i) => !this.ingredients[i] && distance(p, 86 + 428 * i, 108) < 80) ?? -1
      if (this.step === 2 && this.ready && x > 168 && x < 432 && y > 349) {
        this.step = 3
        this.pointer = null
        return
      }
      if (this.step === 2 && distance(p, 300, 197) < 202) this.held = 1
      if (this.step === 3) {
        if (distance(p, 75, 240) < 76) this.held = 1
        if (x > 455 && x < 597 && y >= 91 && y < 310) this.amount = [0.7, 1, 1.3][Math.floor((y - 91) / 73)]
      }
      if (this.step === 4 && Math.abs(x - 300) < 155 && y > 245) this.held = 1
      if (this.step === 6 && distance(p, 135 + 165 * this.dropped, 71) < 85) this.held = 1
      if (this.step === 7 && t - this.boiledAt >= 1200 && distance(p, 300, 250) < 178) this.serve(t)
    } else if (!prev) return
    this.pointer = end ? null : p
    if (this.step === 0 && end && this.held >= 0 && distance(p, 300, 232) < 147) {
      this.ingredients[this.held] = true
      if (this.ingredients.every(Boolean)) this.step = 1
    } else if (
      this.step === 1 &&
      prev &&
      !down &&
      distance(p, 300, 219) < 189 &&
      distance(p, 300, 219) > 28
    ) {
      const a = Math.atan2(y - 219, x - 300) - Math.atan2(prev.y - 219, prev.x - 300)
      this.stir += Math.min(0.55, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))))
      if (this.progress === 1) {
        this.step = 2
        this.pointer = null
      }
    } else if (this.step === 2 && this.held === 1 && prev && !down) {
      this.horizontal += Math.min(85, Math.abs(x - prev.x))
      this.vertical += Math.min(85, Math.abs(y - prev.y))
    } else if (this.step === 3 && end && this.held === 1 && distance(p, 300, 205) < 100) {
      this.portion = p
      this.step = 4
    } else if (this.step === 4 && this.held === 1 && end && y < 144 && Math.abs(x - 300) < 142) {
      this.step = 5
    } else if (this.step === 5) {
      for (let i = 0; i < 6; i++) {
        const target = pleat(i)
        if (distance(target, x, y) < 41 && !this.folds.includes(i)) {
          this.folds.push(i)
          this.offsets[i] = (x - target.x) / 41
        }
      }
      if (this.folds.length === 6) {
        this.wrap()
        this.pointer = null
      }
    } else if (this.step === 6 && end && this.held === 1 && distance(p, 300, 251) < 164) {
      this.dropped++
      if (this.dropped === 3) {
        this.step = 7
        this.boiledAt = t
      }
    }
    if (end) this.held = -1
  }
}
