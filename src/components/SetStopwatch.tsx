import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { alertTargetReached, beep, vibrate } from '../app/alerts.ts'
import { useNow } from '../app/useNow.ts'
import { useWakeLock } from '../app/useWakeLock.ts'
import {
  SET_LEAD_IN_MS,
  alertDue,
  elapsedMs,
  formatClock,
  isPaused,
  leadInLeft,
  pauseStopwatch,
  progress,
  resumeStopwatch,
  startStopwatch,
} from '../domain/timers.ts'
import { Button } from './ui.tsx'

/**
 * Cronômetro de tela cheia para série por tempo (prancha, L-sit…): conta 3, 2, 1,
 * mostra o tempo em números grandes (visíveis com o celular no chão), avisa ao
 * atingir a meta e, ao parar, devolve os segundos para o formulário da série.
 */
export function SetStopwatch({
  title,
  targetSec,
  onStop,
  onCancel,
}: {
  title: string
  targetSec: number | null
  onStop: (seconds: number) => void
  onCancel: () => void
}) {
  const [watch, setWatch] = useState(() => startStopwatch(Date.now() + SET_LEAD_IN_MS))
  const now = useNow(100)
  const lastLeadIn = useRef<number | null>(null)
  const alerted = useRef(false)
  const paused = isPaused(watch)
  const leadIn = leadInLeft(watch, now)
  const ms = elapsedMs(watch, now)
  const reached = targetSec !== null && ms >= targetSec * 1000
  useWakeLock(true)

  // Bipe curto em 3, 2, 1 e um mais longo no "já".
  useEffect(() => {
    if (lastLeadIn.current === leadIn) return
    lastLeadIn.current = leadIn
    if (leadIn > 0) beep(1, 120, 660)
    else {
      beep(1, 400, 990)
      vibrate(80)
    }
  }, [leadIn])

  useEffect(() => {
    if (leadIn > 0) return
    const due = alertDue(ms, targetSec, alerted.current)
    if (due === 'none') return
    alerted.current = true
    if (due === 'fire') alertTargetReached()
  }, [ms, targetSec, leadIn])

  const stop = () => (leadIn > 0 ? onCancel() : onStop(Math.max(1, Math.round(ms / 1000))))

  // Fora da árvore da tela (direto no body), para cobrir tudo, inclusive as abas.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cronômetro: ${title}`}
      className={`fixed inset-0 z-50 flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] transition-colors ${
        reached ? 'bg-emerald-950' : 'bg-zinc-950'
      }`}
    >
      <p className="truncate text-center text-lg font-semibold text-zinc-300">{title}</p>

      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        {leadIn > 0 ? (
          <>
            <p className="text-xl text-zinc-400">Prepare-se</p>
            <p role="timer" className="text-[9rem] leading-none font-bold tabular-nums text-amber-300">
              {leadIn}
            </p>
            <Button variant="ghost" onClick={() => setWatch(startStopwatch(Date.now()))}>
              Começar já
            </Button>
          </>
        ) : (
          <>
            <p
              role="timer"
              className={`text-[7.5rem] leading-none font-bold tabular-nums ${reached ? 'text-emerald-300' : paused ? 'text-zinc-500' : ''}`}
            >
              {formatClock(ms / 1000)}
            </p>
            {targetSec !== null && (
              <div className="w-full max-w-sm">
                <div className="h-2 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
                  <div className="h-full bg-emerald-500" style={{ width: `${progress(ms, targetSec) * 100}%` }} />
                </div>
                <p className={`mt-2 text-center text-lg ${reached ? 'font-semibold text-emerald-300' : 'text-zinc-400'}`}>
                  {reached ? `Meta de ${formatClock(targetSec)} atingida!` : `Meta ${formatClock(targetSec)}`}
                </p>
              </div>
            )}
            {paused && <p className="text-zinc-400">Pausado</p>}
          </>
        )}
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Button
            disabled={leadIn > 0}
            className="min-h-16 text-lg"
            onClick={() => setWatch((w) => (isPaused(w) ? resumeStopwatch(w, Date.now()) : pauseStopwatch(w, Date.now())))}
          >
            {paused ? '▶ Continuar' : '❚❚ Pausar'}
          </Button>
          <Button variant="primary" className="min-h-16 text-lg" onClick={stop}>
            ■ Parar
          </Button>
        </div>
        <Button variant="ghost" className="w-full" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>,
    document.body,
  )
}
