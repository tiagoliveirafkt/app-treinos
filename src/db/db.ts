import Dexie, { type EntityTable } from 'dexie'
import { upgradeToV2 } from './migrations.ts'
import { nowIso } from './rows.ts'
import { buildSeed } from './seed.ts'
import type {
  BodyMeasurement,
  Exercise,
  Session,
  SessionExercise,
  SetEntry,
  Setting,
  TemplateExercise,
  WorkoutTemplate,
} from './types.ts'

export type AppDB = Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  templates: EntityTable<WorkoutTemplate, 'id'>
  templateExercises: EntityTable<TemplateExercise, 'id'>
  sessions: EntityTable<Session, 'id'>
  sessionExercises: EntityTable<SessionExercise, 'id'>
  sets: EntityTable<SetEntry, 'id'>
  bodyMeasurements: EntityTable<BodyMeasurement, 'id'>
  settings: EntityTable<Setting, 'key'>
}

/**
 * Banco local (IndexedDB): fonte da verdade no aparelho.
 * `updatedAt` é indexado em todas as tabelas para a sincronização da fase 7.
 * Ao mudar o esquema, criar uma nova `db.version(n)`; nunca editar uma versão publicada.
 */
export const db = new Dexie('app-treinos') as AppDB

db.version(1).stores({
  exercises: 'id, updatedAt',
  templates: 'id, updatedAt',
  templateExercises: 'id, templateId, exerciseId, updatedAt',
  sessions: 'id, templateId, startedAt, updatedAt',
  sessionExercises: 'id, sessionId, exerciseId, updatedAt',
  sets: 'id, sessionExerciseId, loggedAt, updatedAt',
  bodyMeasurements: 'id, date, updatedAt',
  settings: 'key, updatedAt',
})

// Fase 3b: bloco de core. Mesmos índices; a migração preenche os campos novos.
db.version(2)
  .stores({})
  .upgrade((tx) => upgradeToV2(tx, nowIso()))

// Só roda quando o banco nasce (já na versão mais nova; as migrações não rodam).
db.on('populate', (tx) => {
  const seed = buildSeed(nowIso())
  tx.table('exercises').bulkAdd(seed.exercises)
  tx.table('templates').bulkAdd(seed.templates)
})

/** Pede ao navegador para não apagar os dados locais quando faltar espaço. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
