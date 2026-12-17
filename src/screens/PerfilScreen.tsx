import { useSyncExternalStore } from 'react'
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

export function PerfilScreen() {
  const online = useOnline()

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
        <Placeholder phase={6}>
          Altura, idade e histórico de peso, novas medições e exportação dos dados.
        </Placeholder>
        <Placeholder phase={7}>Conta e status de sincronização com a nuvem.</Placeholder>
      </div>
    </>
  )
}
