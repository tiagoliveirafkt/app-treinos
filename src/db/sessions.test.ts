import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db.ts'
import {
  addExerciseToSession,
  discardSession,
  finishSession,
  logSet,
  removeSessionExercise,
  replaceSessionExercise,
  startFreeSession,
  startSessionFromTemplate,
  updateSessionExercise,
  deleteSet,
} from './sessions.ts'
import { addExerciseToTemplate } from './templates.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const values = (loadKg: number, reps: number) => ({ loadKg, reps, durationSec: null, loadEnteredAsPlates: false })

async function peito() {
  return (await db.templates.filter((t) => t.name === 'Peito e tríceps').first())!
}

describe('sessões', () => {
  it('iniciar pela ficha copia nome e exercícios em ordem', async () => {
    const t = await peito()
    await addExerciseToTemplate(t.id, 'e1')
    await addExerciseToTemplate(t.id, 'e2')
    const id = await startSessionFromTemplate(t.id)
    const session = (await db.sessions.get(id))!
    expect(session).toMatchObject({ templateId: t.id, name: 'Peito e tríceps', finishedAt: null, location: 'gym' })
    const items = (await db.sessionExercises.where('sessionId').equals(id).sortBy('order')).filter((i) => i.block === 'main')
    expect(items.map((i) => [i.exerciseId, i.order, i.skipped])).toEqual([
      ['e1', 0, false],
      ['e2', 1, false],
    ])
  })

  it('treino livre não tem ficha e usa nome padrão', async () => {
    const id = await startFreeSession('  ', 'outdoor')
    expect(await db.sessions.get(id)).toMatchObject({ templateId: null, name: 'Treino livre', location: 'outdoor' })
  })

  it('finalizar grava horário e nota', async () => {
    const id = await startFreeSession('Parque', 'outdoor')
    await finishSession(id, ' joelho ok ')
    const s = (await db.sessions.get(id))!
    expect(s.finishedAt).not.toBeNull()
    expect(s.note).toBe('joelho ok')
  })

  it('descartar exclui sessão, exercícios e séries', async () => {
    const id = await startFreeSession('', 'home')
    const item = await addExerciseToSession(id, 'e1')
    const set = await logSet(item, values(10, 12), false)
    await discardSession(id)
    expect((await db.sessions.get(id))!.deletedAt).not.toBeNull()
    expect((await db.sessionExercises.get(item))!.deletedAt).not.toBeNull()
    expect((await db.sets.get(set))!.deletedAt).not.toBeNull()
  })
})

describe('séries', () => {
  it('guarda o descanso cronometrado antes da série', async () => {
    const id = await startFreeSession('', 'gym')
    const item = await addExerciseToSession(id, 'e1')
    const first = await logSet(item, values(60, 12), false)
    const second = await logSet(item, values(60, 12), false, 95)
    expect((await db.sets.get(first))!.restSec).toBeNull()
    expect((await db.sets.get(second))!.restSec).toBe(95)
  })

  it('salva na hora, em ordem, e desfaz o pulado', async () => {
    const id = await startFreeSession('', 'gym')
    const item = await addExerciseToSession(id, 'e1')
    await updateSessionExercise(item, { skipped: true })
    const a = await logSet(item, values(20, 15), true)
    const b = await logSet(item, values(60, 12), false)
    expect((await db.sets.get(a))!).toMatchObject({ order: 0, isWarmup: true, loadKg: 20 })
    expect((await db.sets.get(b))!).toMatchObject({ order: 1, isWarmup: false, restSec: null })
    expect((await db.sets.get(b))!.loggedAt).toBeTruthy()
    expect((await db.sessionExercises.get(item))!.skipped).toBe(false)

    await deleteSet(a)
    expect((await db.sets.get(b))!.order).toBe(0)
  })

  it('não remove nem troca exercício que já tem séries', async () => {
    const id = await startFreeSession('', 'gym')
    const item = await addExerciseToSession(id, 'e1')
    const empty = await addExerciseToSession(id, 'e2')
    await logSet(item, values(10, 10), false)

    expect(await removeSessionExercise(item)).toBe(false)
    expect(await replaceSessionExercise(item, 'e9')).toBe(false)
    expect(await replaceSessionExercise(empty, 'e3')).toBe(true)
    expect((await db.sessionExercises.get(empty))!.exerciseId).toBe('e3')
    expect(await removeSessionExercise(empty)).toBe(true)
  })
})
