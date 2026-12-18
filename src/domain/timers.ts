/**
 * Cronômetros calculados pelo horário de início (nunca por contagem de ticks),
 * para ficarem certos depois de a tela bloquear ou o app ir para segundo plano.
 * Horários em milissegundos (Date.now()).
 */
export interface Stopwatch {
  startedAt: number
  /** Quando foi pausado; null se está correndo. */
  pausedAt: number | null
  /** Total já passado em pausa. */
  pausedMs: number
}

export const startStopwatch = (now: number): Stopwatch => ({ startedAt: now, pausedAt: null, pausedMs: 0 })

export const isPaused = (w: Stopwatch) => w.pausedAt !== null

export function elapsedMs(w: Stopwatch, now: number): number {
  return Math.max(0, (w.pausedAt ?? now) - w.startedAt - w.pausedMs)
}

export const elapsedSec = (w: Stopwatch, now: number) => Math.floor(elapsedMs(w, now) / 1000)

export function pauseStopwatch(w: Stopwatch, now: number): Stopwatch {
  return w.pausedAt !== null ? w : { ...w, pausedAt: now }
}

export function resumeStopwatch(w: Stopwatch, now: number): Stopwatch {
  return w.pausedAt === null ? w : { ...w, pausedAt: null, pausedMs: w.pausedMs + Math.max(0, now - w.pausedAt) }
}

/** "0:05", "1:30", "12:00". */
export function formatClock(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}

/** Fração do alvo já cumprida, de 0 a 1 (0 sem alvo). `ms` é o tempo passado. */
export function progress(ms: number, targetSec: number | null): number {
  if (!targetSec || targetSec <= 0) return 0
  return Math.min(1, Math.max(0, ms / (targetSec * 1000)))
}

/** Se o aviso de alvo atingido chegou com atraso maior que isso (app fechado), marca sem tocar. */
export const LATE_ALERT_MS = 10_000

/**
 * O que fazer com o aviso do alvo agora:
 * - `fire`: acabou de atingir; vibrar e tocar.
 * - `silent`: atingiu há muito tempo (o app estava em segundo plano); só marcar como avisado.
 * - `none`: ainda não atingiu, já avisou ou não há alvo.
 * `ms` é o tempo passado.
 */
export function alertDue(ms: number, targetSec: number | null, alerted: boolean): 'fire' | 'silent' | 'none' {
  if (alerted || !targetSec || targetSec <= 0) return 'none'
  const over = ms - targetSec * 1000
  if (over < 0) return 'none'
  return over <= LATE_ALERT_MS ? 'fire' : 'silent'
}

/** Passo dos botões −/+ do alvo e limites. */
export const TARGET_STEP_SEC = 15
const TARGET_MIN_SEC = 15
const TARGET_MAX_SEC = 600

/** Ajusta o alvo de um descanso; sem alvo, o + começa em 60 s e o − continua sem alvo. */
export function adjustTarget(targetSec: number | null, deltaSec: number): number | null {
  if (targetSec === null) return deltaSec > 0 ? 60 : null
  return Math.min(TARGET_MAX_SEC, Math.max(TARGET_MIN_SEC, targetSec + deltaSec))
}

// ---------- Descanso ----------

export interface RestTimer {
  sessionId: string
  /** Exercício da sessão em que o descanso foi iniciado. */
  sessionExerciseId: string
  watch: Stopwatch
  targetSec: number | null
  alerted: boolean
  /** Quando o usuário encerrou; o tempo fica guardado para a próxima série. */
  endedAt: number | null
}

export function startRest(sessionId: string, sessionExerciseId: string, targetSec: number | null, now: number): RestTimer {
  return { sessionId, sessionExerciseId, watch: startStopwatch(now), targetSec, alerted: false, endedAt: null }
}

/** Encerrar = parar o relógio; o tempo vai junto com a próxima série salva. */
export function endRest(timer: RestTimer, now: number): RestTimer {
  if (timer.endedAt !== null) return timer
  return { ...timer, watch: pauseStopwatch(timer.watch, now), endedAt: now }
}

/** Um descanso encerrado e esquecido não vale para uma série feita muito depois. */
export const REST_PENDING_MAX_MS = 10 * 60_000

/**
 * Segundos de descanso a gravar na série que está sendo salva agora (`restSec`),
 * ou null se não há descanso cronometrado desta sessão que valha para ela.
 */
export function restForNextSet(timer: RestTimer | null, sessionId: string, now: number): number | null {
  if (!timer || timer.sessionId !== sessionId) return null
  if (timer.endedAt !== null && now - timer.endedAt > REST_PENDING_MAX_MS) return null
  return Math.round(elapsedMs(timer.watch, now) / 1000)
}

// ---------- Série por tempo ----------

/** Contagem regressiva antes de uma série por tempo, para dar tempo de se posicionar. */
export const SET_LEAD_IN_MS = 3000

/** Segundos que faltam para começar (contagem 3, 2, 1), ou 0 se já começou. */
export function leadInLeft(w: Stopwatch, now: number): number {
  return w.startedAt > now ? Math.ceil((w.startedAt - now) / 1000) : 0
}
