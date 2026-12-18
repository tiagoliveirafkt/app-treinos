/**
 * Avisos dos cronômetros: vibração (Android) e bipe pelo Web Audio (Android e iPhone;
 * o Safari não vibra em PWA). O áudio só toca se foi destravado por um toque do usuário,
 * por isso `unlockAudio` é chamado nos botões que iniciam um cronômetro.
 */
let ctx: AudioContext | null = null

export function unlockAudio(): void {
  if (typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}

/** Bipes curtos: `count` vezes, `ms` cada, em `freq` Hz. */
export function beep(count = 1, ms = 180, freq = 880): void {
  if (!ctx) return
  const start = ctx.currentTime + 0.02
  for (let i = 0; i < count; i++) {
    const t = start + i * ((ms * 2) / 1000)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + ms / 1000 + 0.02)
  }
}

export function vibrate(pattern: number | number[]): void {
  navigator.vibrate?.(pattern)
}

/** Aviso forte de alvo atingido (fim do descanso, meta de tempo da série). */
export function alertTargetReached(): void {
  vibrate([300, 150, 300, 150, 500])
  beep(3, 200, 880)
}
