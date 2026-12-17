import { useEffect, useState, useSyncExternalStore } from 'react'
import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine)
}

/** Se o navegador garantiu que não apaga os dados locais (null enquanto verifica). */
function usePersistedStorage() {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    const check = navigator.storage?.persisted?.() ?? Promise.resolve(false)
    check.then((value) => alive && setPersisted(value))
    return () => {
      alive = false
    }
  }, [])
  return persisted
}

export function PerfilScreen() {
  const online = useOnline()
  const persisted = usePersistedStorage()

  return (
    <>
      <ScreenHeader title="Perfil" />
      <div className="space-y-4">
        <section className="flex items-center justify-between rounded-2xl bg-zinc-900 p-5">
          <span className="text-zinc-400">Conexão</span>
          <span className="flex items-center gap-2 font-medium">
            <span
              className={`size-2.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`}
              aria-hidden
            />
            {online ? 'Online' : 'Offline'}
          </span>
        </section>
        <section className="flex items-center justify-between gap-4 rounded-2xl bg-zinc-900 p-5">
          <span className="text-zinc-400">Dados no aparelho</span>
          <span className="text-right font-medium">
            {persisted === null ? '…' : persisted ? 'Protegidos' : 'Podem ser limpos pelo navegador'}
          </span>
        </section>
        <Placeholder phase={6}>
          Altura, idade e histórico de peso, novas medições e exportação dos dados.
        </Placeholder>
        <Placeholder phase={7}>Conta e status de sincronização com a nuvem.</Placeholder>
      </div>
    </>
  )
}
