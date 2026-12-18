import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { addCoreExercise, addCoreSuggestion, moveToBlock, swapCoreSuggestion } from './core.ts'
import { db } from './db.ts'
import { addExerciseToSession, finishSession, logSet, reorderSessionExercise, startFreeSession, startSessionFromTemplate } from './sessions.ts'
import { setSetting, SETTINGS } from './settings.ts'
import { addExerciseToTemplate } from './templates.ts'

beforeEach(async () => {
  db.close()
  await Dexie.delete('app-treinos')
  await db.open()
})

const template = async (name: string) => (await db.templates.filter((t) => t.name === name).first())!
const exercise = async (name: string) => (await db.exercises.filter((e) => e.name === name).first())!
const items = async (sessionId: string) => {
  const rows = (await db.sessionExercises.where('sessionId').equals(sessionId).toArray()).filter((r) => r.deletedAt === null)
  const names = new Map((await db.exercises.toArray()).map((e) => [e.id, e.name]))
  const rank = { skill: 0, main: 1, core_finisher: 2 }
  return rows
    .sort((a, b) => rank[a.block] - rank[b.block] || a.order - b.order)
    .map((r) => ({ ...r, name: names.get(r.exerciseId)! }))
}
const values = { loadKg: null, reps: 10, durationSec: 30, loadEnteredAsPlates: false }

describe('dados iniciais do core', () => {
  it('fichas têm foco de core e exercícios de core têm categoria', async () => {
    expect(await template('Costas e bíceps')).toMatchObject({ coreFocus: ['classic', 'isometric'], coreAvoidDemands: ['grip'] })
    expect(await exercise('Dragon flag')).toMatchObject({ primaryMuscle: 'core', coreCategory: 'long_lever', minDaysBetween: 2, maxPerWeek: 2 })
    expect(await exercise('L-sit')).toMatchObject({ isSkill: true, demands: ['triceps'] })
    expect(await db.exercises.filter((e) => e.primaryMuscle === 'abdomen').count()).toBe(0)
  })
})

describe('core do dia na sessão', () => {
  it('iniciar a ficha acrescenta o core sugerido: habilidade no início e finalizador no fim', async () => {
    const peito = await template('Peito e tríceps')
    await addExerciseToTemplate(peito.id, (await exercise('Supino reto com barra')).id)
    const id = await startSessionFromTemplate(peito.id)
    const list = await items(id)
    const core = list.filter((i) => i.block !== 'main')
    expect(core.length).toBe(3)
    expect(core.every((i) => i.suggested)).toBe(true)
    expect(list.find((i) => i.block === 'main')?.name).toBe('Supino reto com barra')
    expect(list.filter((i) => i.block === 'core_finisher').every((i) => i.supersetGroup === 1)).toBe(true)
    // Não duplica se pedir de novo.
    expect(await addCoreSuggestion(id)).toBe(0)
  })

  it('o treino seguinte não repete o core feito no anterior', async () => {
    const first = await startFreeSession('', 'gym')
    const firstCore = (await items(first)).filter((i) => i.block !== 'main')
    for (const it of firstCore) await logSet(it.id, values, false)
    await finishSession(first, null)

    await new Promise((r) => setTimeout(r, 5))
    const second = await startFreeSession('', 'gym')
    const secondIds = new Set((await items(second)).map((i) => i.exerciseId))
    for (const it of firstCore) expect(secondIds.has(it.exerciseId)).toBe(false)
  })

  it('quantidade vem da preferência guardada', async () => {
    await setSetting(SETTINGS.coreRules, { targetCount: 2, maxSkill: 0 })
    const id = await startFreeSession('', 'home')
    const core = (await items(id)).filter((i) => i.block !== 'main')
    expect(core).toHaveLength(2)
    expect(core.every((i) => i.block === 'core_finisher')).toBe(true)
  })

  it('trocar por outra sugestão, adicionar e mover entre blocos', async () => {
    const id = await startFreeSession('', 'gym')
    const finisher = (await items(id)).find((i) => i.block === 'core_finisher')!
    expect(await swapCoreSuggestion(finisher.id)).toBe(true)
    const swapped = (await db.sessionExercises.get(finisher.id))!
    expect(swapped.exerciseId).not.toBe(finisher.exerciseId)
    expect(new Set((await items(id)).map((i) => i.exerciseId)).size).toBe((await items(id)).length)

    const lsit = await exercise('L-sit')
    const added = await addCoreExercise(id, lsit)
    expect((await db.sessionExercises.get(added))!.block).toBe('skill')

    await moveToBlock(added, 'core_finisher')
    expect(await db.sessionExercises.get(added)).toMatchObject({ block: 'core_finisher', supersetGroup: 1 })
    await moveToBlock(added, 'main')
    expect(await db.sessionExercises.get(added)).toMatchObject({ block: 'main', supersetGroup: null })
  })

  it('arrastar reordena só dentro do bloco', async () => {
    const id = await startFreeSession('', 'gym')
    const supino = await addExerciseToSession(id, (await exercise('Supino reto com barra')).id)
    const remada = await addExerciseToSession(id, (await exercise('Remada curvada com barra')).id)
    const before = await items(id)
    const finisher = before.filter((i) => i.block === 'core_finisher').map((i) => i.id)

    await reorderSessionExercise(supino, 9) // passa do fim do bloco: vai para o fim do treino, não para o core
    let list = await items(id)
    expect(list.filter((i) => i.block === 'main').map((i) => i.id)).toEqual([remada, supino])
    expect(list.filter((i) => i.block === 'core_finisher').map((i) => i.id)).toEqual(finisher)
    expect(list.map((i) => i.order)).toEqual(list.map((_, i) => i))

    await reorderSessionExercise(finisher[1], 0)
    list = await items(id)
    expect(list.filter((i) => i.block === 'core_finisher').map((i) => i.id)).toEqual([finisher[1], finisher[0], ...finisher.slice(2)])
    expect(list.filter((i) => i.block === 'main').map((i) => i.id)).toEqual([remada, supino])
  })
})

describe('migração da versão 1 para a 2', () => {
  it('preenche campos novos, junta o core aos exercícios existentes e não perde dados', async () => {
    db.close()
    await Dexie.delete('app-treinos')
    const v1 = new Dexie('app-treinos')
    v1.version(1).stores({
      exercises: 'id, updatedAt',
      templates: 'id, updatedAt',
      templateExercises: 'id, templateId, exerciseId, updatedAt',
      sessions: 'id, templateId, startedAt, updatedAt',
      sessionExercises: 'id, sessionId, exerciseId, updatedAt',
      sets: 'id, sessionExerciseId, loggedAt, updatedAt',
      bodyMeasurements: 'id, date, updatedAt',
      settings: 'key, updatedAt',
    })
    const old = '2026-12-01T10:00:00.000Z'
    const row = { createdAt: old, updatedAt: old, deletedAt: null }
    const base = { secondaryMuscles: [], equipment: 'nenhum', locations: ['gym'], measureType: 'time', defaultReps: 12, usesBodyweight: true, barWeightKg: null, techniqueNote: null, machineSetting: null, restTargetSec: null, archived: false }
    await v1.table('exercises').bulkAdd([
      { ...row, ...base, id: 'prancha', name: 'Prancha', primaryMuscle: 'abdomen', techniqueNote: 'minha dica' },
      { ...row, ...base, id: 'fl', name: 'Front lever tuck', primaryMuscle: 'costas', secondaryMuscles: ['abdomen'] },
      { ...row, ...base, id: 'supino', name: 'Supino', primaryMuscle: 'peito', measureType: 'load_reps', usesBodyweight: false },
    ])
    await v1.table('templates').bulkAdd([
      { ...row, id: 't1', name: 'Peito e tríceps', rotationOrder: 1, rotationGroup: null },
      { ...row, id: 't2', name: 'Minha ficha', rotationOrder: null, rotationGroup: null },
    ])
    await v1.table('sessions').add({ ...row, id: 's1', templateId: 't1', name: 'Peito e tríceps', startedAt: old, finishedAt: old, location: 'gym', note: null })
    await v1.table('sessionExercises').add({ ...row, id: 'se1', sessionId: 's1', exerciseId: 'supino', order: 0, skipped: false, effort: 'hard', increaseNext: true, note: 'ok', machineSetting: null })
    await v1.table('sets').add({ ...row, id: 'set1', sessionExerciseId: 'se1', order: 0, isWarmup: false, reps: 10, loadKg: 60, loadEnteredAsPlates: false, durationSec: null, restSec: null, loggedAt: old })
    v1.close()

    await db.open()

    expect(db.verno).toBe(2)
    const prancha = (await db.exercises.get('prancha'))!
    expect(prancha).toMatchObject({ name: 'Prancha', primaryMuscle: 'core', coreCategory: 'isometric', techniqueNote: 'minha dica' })
    expect(prancha.updatedAt > old).toBe(true)
    expect(await db.exercises.get('fl')).toMatchObject({ primaryMuscle: 'core', secondaryMuscles: ['costas'], isSkill: true, demands: ['grip', 'shoulders'] })
    expect(await db.exercises.get('supino')).toMatchObject({ coreCategory: null, demands: [], isSkill: false, minDaysBetween: null, maxPerWeek: null })
    expect(await db.exercises.filter((e) => e.name === 'Prancha padrão').count()).toBe(0) // não duplicou
    expect(await db.exercises.filter((e) => e.name === 'Dragon flag').count()).toBe(1) // entrou o que faltava

    expect(await db.templates.get('t1')).toMatchObject({ coreFocus: ['obliques'], coreAvoidDemands: ['triceps'] })
    expect(await db.templates.get('t2')).toMatchObject({ coreFocus: [], coreAvoidDemands: [] })
    expect(await db.sessionExercises.get('se1')).toMatchObject({ block: 'main', supersetGroup: null, suggested: false, effort: 'hard', note: 'ok' })
    expect(await db.sets.get('set1')).toMatchObject({ loadKg: 60, reps: 10 })
    expect(await db.sessions.count()).toBe(1)
  })
})
