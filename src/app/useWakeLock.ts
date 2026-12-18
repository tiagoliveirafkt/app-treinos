import { useEffect } from 'react'

/**
 * Mantém a tela acesa enquanto `active` (cronômetro correndo), para o aviso do alvo
 * chegar na hora. O navegador solta a trava quando o app sai da tela; ela é pedida
 * de novo ao voltar. Sem suporte, não faz nada.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) void next.release()
        else lock = next
      } catch {
        // Sem permissão ou bateria fraca: segue sem manter a tela acesa.
      }
    }

    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [active])
}
