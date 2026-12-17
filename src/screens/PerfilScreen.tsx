import { useEffect, useState, useSyncExternalStore } from 'react'
import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'
import { Field, Segmented } from '../components/ui.tsx'
import { SETTINGS, setSetting, useSetting } from '../db/settings.ts'

const CORE_COUNTS = { '2': '2 exercícios', '3': '3 exercícios' }
const SKILL_COUNTS = { '0': 'Nenhum', '1': 'Até 1', '2': 'Até 2' }

/** Quantidades usadas na sugestão do core do dia (as regras ficam em dados). */
function CoreRulesSection() {
  const rules = useSetting(SETTINGS.coreRules)
  if (!rules) return null
  return (
    <section className="space-y-4 rounded-2xl bg-zinc-900 p-5">
      <div>
        <h2 className="font-medium">Core do dia</h2>
        <p className="text-xs text-zinc-500">
          Foco de cada ficha em Biblioteca › Fichas; categoria e intervalos em cada exercício de core.
        </p>
      </div>
      <Field label="Quantos exercícios sugerir">
        <Segmented
          value={String(rules.targetCount) as keyof typeof CORE_COUNTS}
          onChange={(v) => setSetting(SETTINGS.coreRules, { targetCount: Number(v) })}
          options={CORE_COUNTS}
        />
      </Field>
      <Field label="Habilidade no início do treino">
        <Segmented
          value={String(rules.maxSkill) as keyof typeof SKILL_COUNTS}
          onChange={(v) => setSetting(SETTINGS.coreRules, { maxSkill: Number(v) })}
          options={SKILL_COUNTS}
        />
      </Field>
    </section>
  )
}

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
        <CoreRulesSection />
        <Placeholder phase={6}>
          Altura, idade e histórico de peso, novas medições e exportação dos dados.
        </Placeholder>
        <Placeholder phase={7}>Conta e status de sincronização com a nuvem.</Placeholder>
      </div>
    </>
  )
}
