import { CORE_MUSCLE } from '../db/catalog.ts'
import type { CoreCategory, Demand, Exercise, Location, SessionBlock } from '../db/types.ts'
import { daysSince, formatDaysAgo } from './dates.ts'

/**
 * Sugestão do core do dia (docs/especificacao.md, Bloco de core, Regras da sugestão).
 * Tudo que é ajustável vem de dados: categoria, exigências, habilidade e intervalos ficam
 * no exercício; foco e "evitar no fim" ficam na ficha; quantidades ficam em `CoreRules`.
 */

export interface CoreRules {
  targetCount: number // total de exercícios de core no dia (2 ou 3)
  maxSkill: number // quantos podem ir para o bloco de habilidade no início
}

export const DEFAULT_CORE_RULES: CoreRules = { targetCount: 3, maxSkill: 1 }

export interface CoreTemplateRules {
  coreFocus: CoreCategory[]
  coreAvoidDemands: Demand[]
}

/** Um exercício de core feito (não pulado, com séries) numa sessão anterior. */
export interface CoreHistoryEntry {
  exerciseId: string
  sessionId: string
  date: string // startedAt da sessão
}

export interface CoreSuggestionInput {
  exercises: Exercise[]
  template: CoreTemplateRules | null // null = treino livre
  location: Location
  history: CoreHistoryEntry[] // só sessões anteriores à atual
  previousSessionId: string | null // a sessão imediatamente anterior (qualquer ficha)
  now: Date
  rules: CoreRules
}

export type CoreBlock = Extract<SessionBlock, 'skill' | 'core_finisher'>

export interface CoreCandidate {
  exercise: Exercise
  block: CoreBlock
  /** Combina com a ficha: categoria no foco ou, na habilidade, exige o que a ficha treina. */
  inFocus: boolean
  lastDone: string | null
  reason: string
}

/** Por que um exercício ficou de fora (para explicar e testar as regras). */
export type Exclusion = 'previous_session' | 'min_days' | 'max_per_week' | 'avoid_demand' | 'location'

const WEEK_DAYS = 7
/** O finalizador é um biset ou triset: pelo menos 2 exercícios. */
const MIN_FINISHER = 2

/** Regras 1 a 4: quem pode entrar hoje e em qual bloco, já ordenados por prioridade (regra 5). */
export function rankCoreCandidates(input: CoreSuggestionInput): {
  ranked: CoreCandidate[]
  excluded: Map<string, Exclusion>
} {
  const { exercises, template, location, history, previousSessionId, now } = input
  const focus = template?.coreFocus ?? []
  const avoid = new Set(template?.coreAvoidDemands ?? [])
  const excluded = new Map<string, Exclusion>()

  const doneDates = new Map<string, string[]>()
  for (const h of history) doneDates.set(h.exerciseId, [...(doneDates.get(h.exerciseId) ?? []), h.date])
  const inPrevious = new Set(history.filter((h) => h.sessionId === previousSessionId).map((h) => h.exerciseId))

  const ranked: CoreCandidate[] = []
  for (const e of exercises) {
    // 1. Grupo principal core, ativo e possível no local de hoje.
    if (e.deletedAt !== null || e.archived || e.primaryMuscle !== CORE_MUSCLE) continue
    if (!e.locations.includes(location)) {
      excluded.set(e.id, 'location')
      continue
    }
    // 2. Nada do core da sessão anterior.
    if (inPrevious.has(e.id)) {
      excluded.set(e.id, 'previous_session')
      continue
    }
    // 3. Intervalo mínimo e máximo por semana.
    const dates = (doneDates.get(e.id) ?? []).sort()
    const lastDone = dates.at(-1) ?? null
    if (lastDone && e.minDaysBetween !== null && daysSince(lastDone, now) < e.minDaysBetween) {
      excluded.set(e.id, 'min_days')
      continue
    }
    if (e.maxPerWeek !== null && dates.filter((d) => daysSince(d, now) < WEEK_DAYS).length >= e.maxPerWeek) {
      excluded.set(e.id, 'max_per_week')
      continue
    }
    // 6. Habilidade vai para o início; 4. no finalizador, nada que a ficha já cansou.
    const block: CoreBlock = e.isSkill ? 'skill' : 'core_finisher'
    if (block === 'core_finisher' && e.demands.some((d) => avoid.has(d))) {
      excluded.set(e.id, 'avoid_demand')
      continue
    }
    // Habilidade com o corpo descansado: combina com a ficha se usa o que ela treina
    // (L-sit no dia de tríceps) ou se a categoria está no foco.
    const categoryInFocus = e.coreCategory !== null && focus.includes(e.coreCategory)
    const inFocus = categoryInFocus || (block === 'skill' && e.demands.some((d) => avoid.has(d)))
    const when = lastDone ? `última vez ${formatDaysAgo(daysSince(lastDone, now))}` : 'nunca feito'
    const why = block === 'skill' ? 'habilidade' : inFocus ? 'foco da ficha' : 'completa o core'
    ranked.push({ exercise: e, block, inFocus, lastDone, reason: `${why} · ${when}` })
  }

  // 5. Foco da ficha primeiro; dentro disso, o que está há mais tempo sem fazer.
  ranked.sort(
    (a, b) =>
      Number(b.inFocus) - Number(a.inFocus) ||
      (a.lastDone ?? '').localeCompare(b.lastDone ?? '') ||
      a.exercise.name.localeCompare(b.exercise.name, 'pt-BR'),
  )
  return { ranked, excluded }
}

/**
 * Escolhe o core do dia. Até `maxSkill` exercícios de habilidade vão para o início, desde que
 * sobrem pelo menos 2 para o finalizador; o finalizador começa pelas categorias do foco e
 * completa com as outras, alternando categorias para variar, até `targetCount` no total.
 */
export function suggestCore(input: CoreSuggestionInput): CoreCandidate[] {
  const { ranked } = rankCoreCandidates(input)
  const { targetCount, maxSkill } = input.rules
  const skillSlots = Math.max(0, Math.min(maxSkill, targetCount - MIN_FINISHER))
  const skills = ranked.filter((c) => c.block === 'skill').slice(0, skillSlots)
  const finishers = ranked.filter((c) => c.block === 'core_finisher')
  return [...skills, ...pickVaried(finishers, targetCount - skills.length)]
}

/** Foco primeiro; dentro de cada grupo, rodadas em que cada categoria entra uma vez por vez. */
function pickVaried(candidates: CoreCandidate[], count: number): CoreCandidate[] {
  const picked: CoreCandidate[] = []
  for (const group of [candidates.filter((c) => c.inFocus), candidates.filter((c) => !c.inFocus)]) {
    for (let round = 1; picked.length < count && round <= count; round++) {
      for (const c of group) {
        if (picked.length >= count) break
        if (picked.includes(c)) continue
        const sameCategory = picked.filter((p) => p.exercise.coreCategory === c.exercise.coreCategory).length
        if (sameCategory < round) picked.push(c)
      }
    }
  }
  return picked
}
