import type { Transaction } from 'dexie'
import { foldText } from '../domain/exerciseFilter.ts'
import { CORE_MUSCLE } from './catalog.ts'
import { newRow } from './rows.ts'
import { CORE_EXERCISES, TEMPLATES, coreExerciseData } from './seed.ts'
import type { Exercise, SessionExercise, WorkoutTemplate } from './types.ts'

const OLD_ABS_MUSCLE = 'abdomen'
const toCore = (m: string) => (m === OLD_ABS_MUSCLE ? CORE_MUSCLE : m)

/**
 * Versão 2 (fase 3b, bloco de core). Nada é apagado:
 * - campos novos ganham valores padrão; o grupo 'abdomen' vira 'core';
 * - os exercícios de core da especificação entram na biblioteca; se já existe um com o
 *   mesmo nome (ou nome antigo), ele recebe categoria e exigências em vez de ser duplicado;
 * - fichas com o nome das fichas iniciais recebem o foco de core da especificação;
 * - exercícios das sessões já feitas ficam no bloco 'main'.
 * Toda linha alterada recebe `updatedAt` novo, para a sincronização enxergar a mudança.
 */
export async function upgradeToV2(tx: Transaction, now: string): Promise<void> {
  const exercises = tx.table<Exercise, string>('exercises')
  const templates = tx.table<WorkoutTemplate, string>('templates')
  const sessionExercises = tx.table<SessionExercise, string>('sessionExercises')

  await exercises.toCollection().modify((e) => {
    e.coreCategory ??= null
    e.demands ??= []
    e.isSkill ??= false
    e.minDaysBetween ??= null
    e.maxPerWeek ??= null
    e.primaryMuscle = toCore(e.primaryMuscle)
    e.secondaryMuscles = [...new Set(e.secondaryMuscles.map(toCore))].filter((m) => m !== e.primaryMuscle)
    e.updatedAt = now
  })

  const existing = (await exercises.toArray()).filter((e) => e.deletedAt === null)
  const byName = new Map(existing.map((e) => [foldText(e.name), e]))
  for (const seed of CORE_EXERCISES) {
    const match = [seed.name, ...(seed.aliases ?? [])].map((n) => byName.get(foldText(n))).find(Boolean)
    const data = coreExerciseData(seed)
    if (!match) {
      await exercises.add(newRow(data, now))
      continue
    }
    // Mantém o que o usuário já configurou (nome, local, medida, notas); só acrescenta o core.
    const secondary = new Set(match.secondaryMuscles)
    if (match.primaryMuscle !== CORE_MUSCLE) secondary.add(match.primaryMuscle)
    secondary.delete(CORE_MUSCLE)
    await exercises.update(match.id, {
      primaryMuscle: CORE_MUSCLE,
      secondaryMuscles: [...secondary],
      coreCategory: data.coreCategory,
      demands: data.demands,
      isSkill: data.isSkill,
      minDaysBetween: data.minDaysBetween,
      maxPerWeek: data.maxPerWeek,
      updatedAt: now,
    })
  }

  const seedTemplates = new Map(TEMPLATES.map((t) => [foldText(t.name), t]))
  await templates.toCollection().modify((t) => {
    const seed = seedTemplates.get(foldText(t.name))
    t.coreFocus ??= seed ? [...seed.coreFocus] : []
    t.coreAvoidDemands ??= seed ? [...seed.coreAvoidDemands] : []
    t.updatedAt = now
  })

  await sessionExercises.toCollection().modify((se) => {
    se.block ??= 'main'
    se.supersetGroup ??= null
    se.suggested ??= false
    se.updatedAt = now
  })
}
