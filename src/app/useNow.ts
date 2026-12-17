import { useEffect, useState } from 'react'

/** Horário atual, atualizado a cada `intervalMs` (para tempos que correm na tela). */
export function useNow(intervalMs = 15000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
