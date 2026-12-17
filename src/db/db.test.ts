import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db.ts'
import { createExercise, setExerciseArchived, updateExercise } from './exercises.ts'
import { exerciseDefaults } from './seed.ts'
import {
  addExerciseToTemplate,
  createTemplate,
  deleteTemplate,
  moveRotationSlot,
  moveTemplateExercise,
  removeTemplateExercise,
  setPlannedSets,
  setTemplateRotation,
} from './templates.ts'

beforeEach(async () => {
  await db.delete()
  await db.open() // recria o banco e roda os dados iniciais
})

async function rotation() {
  const templates = await db.templates.filter((t) => t.deletedAt === null).toArray()
  return templates
    .filter((t) => t.rotationOrder !== null)
    .sort((a, b) => a.rotationOrder! - b.rotationOrder! || a.name.localeCompare(b.name))
    .map((t) => `${t.rotationOrder} ${t.name}`)
}

async function items(templateId: string) {
  const rows = await db.templateExercises.where('templateId').equals(templateId).toArray()
  return rows
    .filter((r) => r.deletedAt === null)
    .sort((a, b) => a.order - b.order)
    .map((r) => [r.exerciseId, r.order])
}

describe('dados iniciais', () => {
  it('cria a biblioteca e a rotação com Perna A e B no mesmo lugar', async () => {
    expect(await db.exercises.count()).toBeGreaterThan(30)
    expect(await rotation()).toEqual([
      '1 Peito e tríceps',
      '2 Ombro',
      '3 Costas e bíceps',
      '4 Perna A',
      '4 Perna B',
    ])
    const ids = (await db.exercises.toArray()).map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('exercícios', () => {
  it('cria com campos de sincronização e atualiza o updatedAt ao editar', async () => {
    const id = await createExercise({ ...exerciseDefaults(), name: 'Teste' })
    const created = (await db.exercises.get(id))!
    expect(created.deletedAt).toBeNull()
    expect(created.createdAt).toBe(created.updatedAt)

    await new Promise((r) => setTimeout(r, 5))
    await updateExercise(id, { name: 'Teste 2' })
    await setExerciseArchived(id, true)
    const updated = (await db.exercises.get(id))!
    expect(updated.name).toBe('Teste 2')
    expect(updated.archived).toBe(true)
    expect(updated.updatedAt > created.updatedAt).toBe(true)
    expect(updated.createdAt).toBe(created.createdAt)
  })
})

describe('rotação', () => {
  it('ficha nova entra no fim; com grupo, divide o lugar do grupo', async () => {
    const a = await createTemplate('Braço')
    await setTemplateRotation(a, true, null)
    const b = await createTemplate('Perna C')
    await setTemplateRotation(b, true, ' Perna ')
    expect(await rotation()).toEqual([
      '1 Peito e tríceps',
      '2 Ombro',
      '3 Costas e bíceps',
      '4 Perna A',
      '4 Perna B',
      '4 Perna C',
      '5 Braço',
    ])
    expect((await db.templates.get(b))!.rotationGroup).toBe('perna')
  })

  it('tirar da rotação e excluir fecham o buraco', async () => {
    const ombro = (await db.templates.filter((t) => t.name === 'Ombro').first())!
    await setTemplateRotation(ombro.id, false, null)
    expect(await rotation()).toEqual(['1 Peito e tríceps', '2 Costas e bíceps', '3 Perna A', '3 Perna B'])
    expect((await db.templates.get(ombro.id))!.rotationOrder).toBeNull()

    const peito = (await db.templates.filter((t) => t.name === 'Peito e tríceps').first())!
    await deleteTemplate(peito.id)
    expect(await rotation()).toEqual(['1 Costas e bíceps', '2 Perna A', '2 Perna B'])
    expect((await db.templates.get(peito.id))!.deletedAt).not.toBeNull()
  })

  it('move o slot inteiro de Perna A e B', async () => {
    await moveRotationSlot(3, -1)
    expect(await rotation()).toEqual([
      '1 Peito e tríceps',
      '2 Ombro',
      '3 Perna A',
      '3 Perna B',
      '4 Costas e bíceps',
    ])
  })
})

describe('exercícios da ficha', () => {
  it('adiciona em ordem, reordena, remove e renumera', async () => {
    const tid = await createTemplate('Teste')
    const i1 = await addExerciseToTemplate(tid, 'e1')
    await addExerciseToTemplate(tid, 'e2')
    await addExerciseToTemplate(tid, 'e3')
    expect(await items(tid)).toEqual([['e1', 0], ['e2', 1], ['e3', 2]])

    await moveTemplateExercise(i1, 1)
    expect(await items(tid)).toEqual([['e2', 0], ['e1', 1], ['e3', 2]])

    await moveTemplateExercise(i1, 1)
    await moveTemplateExercise(i1, 1) // já é o último: nada muda
    expect(await items(tid)).toEqual([['e2', 0], ['e3', 1], ['e1', 2]])

    const [first] = await db.templateExercises.where('templateId').equals(tid).filter((r) => r.exerciseId === 'e2').toArray()
    await removeTemplateExercise(first.id)
    expect(await items(tid)).toEqual([['e3', 0], ['e1', 1]])
    expect((await db.templateExercises.get(first.id))!.deletedAt).not.toBeNull()
  })

  it('limita as séries planejadas entre 1 e 10', async () => {
    const tid = await createTemplate('Teste')
    const item = await addExerciseToTemplate(tid, 'e1')
    expect((await db.templateExercises.get(item))!.plannedSets).toBe(3)
    await setPlannedSets(item, 0)
    expect((await db.templateExercises.get(item))!.plannedSets).toBe(1)
    await setPlannedSets(item, 42)
    expect((await db.templateExercises.get(item))!.plannedSets).toBe(10)
  })

  it('excluir a ficha exclui seus itens', async () => {
    const tid = await createTemplate('Teste')
    await addExerciseToTemplate(tid, 'e1')
    await deleteTemplate(tid)
    expect(await items(tid)).toEqual([])
  })
})
