/**
 * Entidades do banco local. Só dados brutos: nenhum indicador é salvo.
 * Os campos seguem docs/especificacao.md (Modelo de dados).
 */

/** Campos comuns a toda linha, necessários para sincronizar sem conflito. */
export interface Row {
  id: string // UUID gerado no aparelho
  createdAt: string // ISO
  updatedAt: string // ISO
  deletedAt: string | null // exclusão lógica
}

export type MeasureType = 'reps' | 'time' | 'load_reps'
export type Effort = 'easy' | 'ok' | 'hard'
export type Location = 'gym' | 'home' | 'outdoor'
/** Categorias do bloco de core (docs/especificacao.md, Bloco de core). */
export type CoreCategory = 'isometric' | 'long_lever' | 'obliques' | 'classic'
/** O que um exercício exige além do core. */
export type Demand = 'grip' | 'triceps' | 'shoulders' | 'hip_flexors'
/** Onde o exercício fica na sessão: habilidade no início, treino, finalizador de core no fim. */
export type SessionBlock = 'skill' | 'main' | 'core_finisher'

export interface ExerciseData {
  name: string
  primaryMuscle: string // chave de MUSCLES, ex.: 'peito'
  secondaryMuscles: string[]
  equipment: string | null // chave de EQUIPMENT; null = não informado
  locations: Location[]
  measureType: MeasureType
  defaultReps: number // 12
  usesBodyweight: boolean // barras, dips, flexões
  barWeightKg: number | null // ex.: 20 no agachamento
  techniqueNote: string | null // dica fixa: 'descer até o fim'
  machineSetting: string | null // regulagem: 'M/-1'
  restTargetSec: number | null
  coreCategory: CoreCategory | null // só para exercícios de core
  demands: Demand[] // o que o exercício exige além do core
  isSkill: boolean // vai para o início do treino
  minDaysBetween: number | null // ex.: 2 no dragon flag
  maxPerWeek: number | null // ex.: 2 no dragon flag
  archived: boolean
}
export interface Exercise extends Row, ExerciseData {}

export interface WorkoutTemplateData {
  name: string // 'Peito e tríceps', 'Perna A'
  rotationOrder: number | null // posição na rotação; null = fora da rotação
  rotationGroup: string | null // 'perna' para A/B alternarem no mesmo slot
  coreFocus: CoreCategory[] // categorias priorizadas no core do dia
  coreAvoidDemands: Demand[] // exigências a evitar no finalizador
}
export interface WorkoutTemplate extends Row, WorkoutTemplateData {}

export interface TemplateExerciseData {
  templateId: string
  exerciseId: string
  order: number
  plannedSets: number // ex.: 3
}
export interface TemplateExercise extends Row, TemplateExerciseData {}

export interface SessionData {
  templateId: string | null // null = treino livre
  name: string // cópia do nome, ex.: 'Peito improvisado'
  startedAt: string // ISO
  finishedAt: string | null
  location: Location
  note: string | null
}
export interface Session extends Row, SessionData {}

export interface SessionExerciseData {
  sessionId: string
  exerciseId: string
  order: number
  skipped: boolean
  block: SessionBlock
  supersetGroup: number | null // biset/triset: mesmo número = mesmo grupo
  suggested: boolean // veio da sugestão de core do dia
  effort: Effort | null
  increaseNext: boolean // 🆙
  note: string | null // sensações e dores do dia
  machineSetting: string | null // regulagem usada hoje
}
export interface SessionExercise extends Row, SessionExerciseData {}

export interface SetEntryData {
  sessionExerciseId: string
  order: number
  isWarmup: boolean
  reps: number | null // null + load_reps => defaultReps
  loadKg: number | null // sempre a carga TOTAL
  loadEnteredAsPlates: boolean // true se digitou só anilhas e o app somou a barra
  durationSec: number | null // séries por tempo
  restSec: number | null // descanso cronometrado antes desta série
  loggedAt: string // ISO, horário exato em que foi salva
}
export interface SetEntry extends Row, SetEntryData {}

export interface BodyMeasurementData {
  date: string
  weightKg: number | null
  heightCm: number | null
  extras: Record<string, number> // outras medidas futuras
}
export interface BodyMeasurement extends Row, BodyMeasurementData {}

/** Preferências em chave e valor (ex.: birthDate). */
export interface Setting {
  key: string
  value: unknown
  updatedAt: string
}
