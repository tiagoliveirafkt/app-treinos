import { useSyncExternalStore } from 'react'
import {
  adjustTarget,
  endRest,
  pauseStopwatch,
  restForNextSet,
  resumeStopwatch,
  startRest,
  type RestTimer,
} from '../domain/timers.ts'

/**
 * O descanso em andamento (um por vez). É estado de tela, não dado do treino:
 * fica no localStorage para sobreviver a trocar de tela, bloquear o celular ou
 * fechar o app, e o tempo é sempre recalculado pelo horário de início.
 * O que vai para o banco é só o `restSec` da série salva depois dele.
 */
const KEY = 'app-treinos:rest-timer'

function load(): RestTimer | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as RestTimer) : null
  } catch {
    return null
  }
}

let state: RestTimer | null = typeof localStorage === 'undefined' ? null : load()
const listeners = new Set<() => void>()

function set(next: RestTimer | null): void {
  state = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Sem armazenamento (modo privado): o descanso vale só enquanto o app está aberto.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useRestTimer(): RestTimer | null {
  return useSyncExternalStore(subscribe, () => state)
}

const update = (fn: (t: RestTimer) => RestTimer) => state && set(fn(state))

export const restTimer = {
  start(sessionId: string, sessionExerciseId: string, targetSec: number | null) {
    set(startRest(sessionId, sessionExerciseId, targetSec, Date.now()))
  },
  pause: () => update((t) => ({ ...t, watch: pauseStopwatch(t.watch, Date.now()) })),
  resume: () => update((t) => ({ ...t, watch: resumeStopwatch(t.watch, Date.now()) })),
  /** Para o relógio; o tempo fica guardado para a próxima série. */
  end: () => update((t) => endRest(t, Date.now())),
  adjustTarget: (deltaSec: number) => update((t) => ({ ...t, targetSec: adjustTarget(t.targetSec, deltaSec), alerted: false })),
  setTarget: (targetSec: number | null) => update((t) => ({ ...t, targetSec, alerted: false })),
  markAlerted: () => update((t) => ({ ...t, alerted: true })),
  /** Descanso a gravar na série que está sendo salva; o descanso termina aqui. */
  takeForSet(sessionId: string): number | null {
    const rest = restForNextSet(state, sessionId, Date.now())
    if (state?.sessionId === sessionId) set(null)
    return rest
  },
  /** Treino finalizado ou descartado: o descanso dele some. */
  clear(sessionId?: string) {
    if (state && (sessionId === undefined || state.sessionId === sessionId)) set(null)
  },
}
