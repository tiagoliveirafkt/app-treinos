import { useCallback, useEffect, useRef } from 'react'

/**
 * Grava um texto enquanto o usuário digita (após `delay` ms parado), e também
 * quando o app vai para segundo plano ou a tela é fechada. Assim nada se perde
 * se o app fechar no meio do treino.
 */
export function useAutosave(value: string, save: (value: string) => void, delay = 700) {
  const saveRef = useRef(save)
  const pending = useRef<string | null>(null)
  const lastValue = useRef(value)

  useEffect(() => {
    saveRef.current = save
  }, [save])

  const flush = useCallback(() => {
    if (pending.current === null) return
    const v = pending.current
    pending.current = null
    saveRef.current(v)
  }, [])

  useEffect(() => {
    if (value === lastValue.current) return
    lastValue.current = value
    pending.current = value
    const id = setTimeout(flush, delay)
    return () => clearTimeout(id)
  }, [value, delay, flush])

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  return flush
}
