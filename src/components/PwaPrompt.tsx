import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Avisa quando o app está pronto para uso offline e quando há uma versão nova.
 * A atualização só acontece quando o usuário toca em "Atualizar", para nunca
 * recarregar a página no meio de um treino.
 */
export function PwaPrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!offlineReady && !needRefresh) return null

  const close = () => {
    setOfflineReady(false)
    setNeedRefresh(false)
  }

  return (
    <div
      role="status"
      className="mx-4 mb-3 flex items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 p-3 text-sm shadow-lg"
    >
      <p className="flex-1">
        {needRefresh ? 'Nova versão disponível.' : 'Pronto para usar sem internet.'}
      </p>
      {needRefresh && (
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="min-h-11 rounded-xl bg-emerald-600 px-4 font-semibold text-white active:bg-emerald-700"
        >
          Atualizar
        </button>
      )}
      <button
        type="button"
        onClick={close}
        className="min-h-11 rounded-xl px-3 text-zinc-400 active:text-zinc-200"
      >
        Fechar
      </button>
    </div>
  )
}
