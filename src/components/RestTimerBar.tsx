import { useEffect, useState } from 'react'
import { alertTargetReached } from '../app/alerts.ts'
import { restTimer, useRestTimer } from '../app/restTimer.ts'
import { useNow } from '../app/useNow.ts'
import { useWakeLock } from '../app/useWakeLock.ts'
import { useActiveSession } from '../db/sessions.ts'
import {
  TARGET_STEP_SEC,
  alertDue,
  elapsedMs,
  formatClock,
  isPaused,
  progress,
  type RestTimer,
} from '../domain/timers.ts'
import { BottomSheet } from './BottomSheet.tsx'
import { Button, Chip, IconButton } from './ui.tsx'

const TARGET_PRESETS = [60, 90, 120, 180]

/**
 * Descanso em andamento, fixo acima das abas em qualquer tela. Toque no tempo
 * para abrir os controles (alvo, pausar, encerrar).
 */
export function RestTimerBar() {
  const timer = useRestTimer()
  const active = useActiveSession()

  // Treino finalizado, descartado ou trocado: o descanso dele não vale mais.
  useEffect(() => {
    if (timer && active !== undefined && active?.id !== timer.sessionId) restTimer.clear()
  }, [timer, active])

  if (!timer || timer.endedAt !== null) return null
  return <RunningRest timer={timer} />
}

function RunningRest({ timer }: { timer: RestTimer }) {
  const now = useNow(250)
  const [open, setOpen] = useState(false)
  const paused = isPaused(timer.watch)
  const ms = elapsedMs(timer.watch, now)
  const target = timer.targetSec
  const reached = target !== null && ms >= target * 1000
  useWakeLock(!paused)

  useEffect(() => {
    const due = alertDue(ms, target, timer.alerted)
    if (due === 'none') return
    if (due === 'fire') alertTargetReached()
    restTimer.markAlerted()
  }, [ms, target, timer.alerted])

  const label = paused
    ? 'descanso pausado'
    : reached
      ? `bora! alvo de ${formatClock(target)}`
      : target !== null
        ? `descanso · alvo ${formatClock(target)}`
        : 'descanso'

  return (
    <div
      role="timer"
      aria-label="Descanso"
      className={`relative border-t transition-colors ${reached ? 'border-emerald-700 bg-emerald-950' : 'border-zinc-800 bg-zinc-900'}`}
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-zinc-800" aria-hidden>
        <div className="h-full bg-emerald-500 transition-[width] duration-200" style={{ width: `${progress(ms, target) * 100}%` }} />
      </div>
      <div className="flex items-center gap-1 px-3 pt-1.5 pb-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-12 min-w-0 flex-1 items-baseline gap-2 text-left"
          aria-label="Abrir controles do descanso"
        >
          <span className={`text-3xl font-bold tabular-nums ${reached ? 'text-emerald-300' : paused ? 'text-zinc-500' : ''}`}>
            {formatClock(ms / 1000)}
          </span>
          <span className={`truncate text-sm ${reached ? 'font-semibold text-emerald-300' : 'text-zinc-400'}`}>{label}</span>
        </button>
        <IconButton
          label={paused ? 'Continuar descanso' : 'Pausar descanso'}
          onClick={paused ? restTimer.resume : restTimer.pause}
          className="text-xl"
        >
          {paused ? '▶' : '❚❚'}
        </IconButton>
        <IconButton label="Encerrar descanso" onClick={restTimer.end} className="text-xl">
          ✕
        </IconButton>
      </div>

      {open && (
        <BottomSheet title="Descanso" onClose={() => setOpen(false)}>
          <div className="space-y-5">
            <p
              className={`text-center text-7xl font-bold tabular-nums ${reached ? 'text-emerald-300' : paused ? 'text-zinc-500' : ''}`}
            >
              {formatClock(ms / 1000)}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
              <div className="h-full bg-emerald-500" style={{ width: `${progress(ms, target) * 100}%` }} />
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium text-zinc-300">Alvo deste descanso</p>
              <div className="flex items-center gap-2">
                <IconButton
                  label="Diminuir alvo"
                  onClick={() => restTimer.adjustTarget(-TARGET_STEP_SEC)}
                  className="size-14 rounded-2xl bg-zinc-800 text-2xl"
                >
                  −
                </IconButton>
                <span className="flex-1 text-center text-2xl font-semibold tabular-nums">
                  {target === null ? 'sem alvo' : formatClock(target)}
                </span>
                <IconButton
                  label="Aumentar alvo"
                  onClick={() => restTimer.adjustTarget(TARGET_STEP_SEC)}
                  className="size-14 rounded-2xl bg-zinc-800 text-2xl"
                >
                  +
                </IconButton>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {TARGET_PRESETS.map((s) => (
                  <Chip key={s} selected={target === s} onClick={() => restTimer.setTarget(s)}>
                    {formatClock(s)}
                  </Chip>
                ))}
                <Chip selected={target === null} onClick={() => restTimer.setTarget(null)}>
                  Sem alvo
                </Chip>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button onClick={paused ? restTimer.resume : restTimer.pause}>{paused ? '▶ Continuar' : '❚❚ Pausar'}</Button>
              <Button variant="primary" onClick={restTimer.end}>
                Encerrar
              </Button>
            </div>
            <p className="text-center text-xs text-zinc-500">O tempo de descanso é gravado junto com a próxima série salva.</p>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}
