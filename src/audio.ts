let ctx: AudioContext | undefined
let music = true
let effects = true
let index = 0
function tone(freq: number, length: number, volume: number) {
  if (!ctx) return
  const s = ctx.createOscillator(),
    g = ctx.createGain()
  const t = ctx.currentTime
  s.type = 'sine'
  s.frequency.value = freq
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  s.connect(g).connect(ctx.destination)
  s.start()
  s.stop(t + length)
}
export function settings(m: boolean, e: boolean) {
  music = m
  effects = e
}
export function enable() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    const melody = [
      392, 440, 523, 0, 587, 659, 523, 0, 440, 392, 330, 294, 330, 0, 0, 0, 294, 330, 392, 523, 440, 0, 392,
      330, 294, 262, 294, 0, 262, 0, 0, 0,
    ]
    setInterval(() => {
      if (!music || document.hidden) return
      const note = melody[index++ % melody.length]
      if (note) {
        tone(note, 1.3, 0.034)
        tone(note * 2, 0.36, 0.009)
      }
      if (index % 4 === 1) tone(note / 2 || 131, 1.6, 0.03)
    }, 415)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}
export function pop(note = 500) {
  if (effects) tone(note, 0.18, 0.085)
}
export function rustle(boiling = false) {
  if (!ctx || !effects) return
  const n = ctx.createBufferSource()
  const count = Math.floor(ctx.sampleRate * (boiling ? 0.32 : 0.1))
  n.buffer = ctx.createBuffer(1, count, ctx.sampleRate)
  const channel = n.buffer.getChannelData(0)
  for (let i = 0; i < count; i++) channel[i] = (Math.random() - 0.5) * 0.12 * (1 - i / count)
  const filter = ctx.createBiquadFilter()
  filter.frequency.value = boiling ? 2200 : 840
  n.connect(filter).connect(ctx.destination)
  n.start()
  if (boiling) tone(230 + Math.random() * 300, 0.09, 0.044)
}
