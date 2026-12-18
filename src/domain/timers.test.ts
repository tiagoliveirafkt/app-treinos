import { describe, expect, it } from 'vitest'
import {
  LATE_ALERT_MS,
  REST_PENDING_MAX_MS,
  adjustTarget,
  alertDue,
  elapsedMs,
  elapsedSec,
  endRest,
  formatClock,
  leadInLeft,
  pauseStopwatch,
  progress,
  restForNextSet,
  resumeStopwatch,
  startRest,
  startStopwatch,
} from './timers.ts'

const T0 = 1_700_000_000_000

describe('cronômetro', () => {
  it('conta pelo horário de início, mesmo sem ticks no meio (tela bloqueada)', () => {
    const w = startStopwatch(T0)
    expect(elapsedMs(w, T0 + 95_400)).toBe(95_400)
    expect(elapsedSec(w, T0 + 95_400)).toBe(95)
  })

  it('pausar congela e continuar desconta o tempo parado', () => {
    let w = startStopwatch(T0)
    w = pauseStopwatch(w, T0 + 10_000)
    expect(elapsedMs(w, T0 + 50_000)).toBe(10_000)
    expect(pauseStopwatch(w, T0 + 20_000)).toBe(w) // pausar de novo não muda
    w = resumeStopwatch(w, T0 + 40_000)
    expect(elapsedMs(w, T0 + 45_000)).toBe(15_000)
    expect(resumeStopwatch(w, T0 + 46_000)).toBe(w)
  })

  it('antes do início (contagem regressiva) o tempo é zero', () => {
    const w = startStopwatch(T0 + 3000)
    expect(elapsedMs(w, T0)).toBe(0)
    expect(leadInLeft(w, T0)).toBe(3)
    expect(leadInLeft(w, T0 + 2100)).toBe(1)
    expect(leadInLeft(w, T0 + 3000)).toBe(0)
  })

  it('formata minutos e segundos', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(5)).toBe('0:05')
    expect(formatClock(90.9)).toBe('1:30')
    expect(formatClock(725)).toBe('12:05')
    expect(formatClock(-3)).toBe('0:00')
  })

  it('progresso em relação ao alvo, limitado a 1', () => {
    expect(progress(45_000, 90)).toBe(0.5)
    expect(progress(200_000, 90)).toBe(1)
    expect(progress(10_000, null)).toBe(0)
  })
})

describe('aviso de alvo', () => {
  it('toca ao atingir, uma vez só', () => {
    expect(alertDue(89_999, 90, false)).toBe('none')
    expect(alertDue(90_000, 90, false)).toBe('fire')
    expect(alertDue(95_000, 90, true)).toBe('none')
  })

  it('não toca atrasado quando o app volta muito depois do alvo', () => {
    expect(alertDue(90_000 + LATE_ALERT_MS, 90, false)).toBe('fire')
    expect(alertDue(90_001 + LATE_ALERT_MS, 90, false)).toBe('silent')
  })

  it('sem alvo não avisa', () => {
    expect(alertDue(500_000, null, false)).toBe('none')
  })

  it('ajusta o alvo com limites', () => {
    expect(adjustTarget(90, 15)).toBe(105)
    expect(adjustTarget(15, -15)).toBe(15)
    expect(adjustTarget(600, 15)).toBe(600)
    expect(adjustTarget(null, 15)).toBe(60)
    expect(adjustTarget(null, -15)).toBeNull()
  })
})

describe('descanso antes da série', () => {
  it('série salva com o descanso ainda correndo leva o tempo até agora', () => {
    const rest = startRest('s1', 'i1', 90, T0)
    expect(restForNextSet(rest, 's1', T0 + 92_400)).toBe(92)
  })

  it('descanso encerrado guarda o tempo do encerramento', () => {
    const rest = endRest(startRest('s1', 'i1', 90, T0), T0 + 80_000)
    expect(restForNextSet(rest, 's1', T0 + 140_000)).toBe(80)
    expect(endRest(rest, T0 + 200_000)).toBe(rest)
  })

  it('ignora descanso de outra sessão ou encerrado há muito tempo', () => {
    const rest = startRest('s1', 'i1', null, T0)
    expect(restForNextSet(rest, 's2', T0 + 60_000)).toBeNull()
    expect(restForNextSet(null, 's1', T0)).toBeNull()
    const ended = endRest(rest, T0 + 60_000)
    expect(restForNextSet(ended, 's1', T0 + 60_000 + REST_PENDING_MAX_MS + 1)).toBeNull()
  })

  it('pausa no descanso não conta', () => {
    let rest = startRest('s1', 'i1', 90, T0)
    rest = { ...rest, watch: pauseStopwatch(rest.watch, T0 + 30_000) }
    rest = { ...rest, watch: resumeStopwatch(rest.watch, T0 + 50_000) }
    expect(restForNextSet(rest, 's1', T0 + 80_000)).toBe(60)
  })
})
