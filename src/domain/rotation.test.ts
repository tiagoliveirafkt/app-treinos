import { describe, expect, it } from 'vitest'
import { buildSlots, joinRotation, moveSlot, normalizeGroup, removeFromSlots, slotsToOrders } from './rotation.ts'

const t = (id: string, rotationOrder: number | null, rotationGroup: string | null = null, deletedAt: string | null = null) => ({
  id,
  name: id,
  rotationOrder,
  rotationGroup,
  deletedAt,
})

const templates = [
  t('peito', 1),
  t('ombro', 2),
  t('costas', 3),
  t('pernaB', 4, 'perna'),
  t('pernaA', 4, 'perna'),
  t('livre', null),
  t('apagada', 5, null, '2026-01-01T00:00:00Z'),
]
const groupOf = (id: string) => templates.find((x) => x.id === id)?.rotationGroup ?? null

describe('buildSlots', () => {
  it('agrupa fichas com a mesma posição e ignora as fora da rotação e excluídas', () => {
    expect(buildSlots(templates)).toEqual([['peito'], ['ombro'], ['costas'], ['pernaA', 'pernaB']])
  })

  it('aceita posições com buracos', () => {
    expect(buildSlots([t('a', 7), t('b', 2)])).toEqual([['b'], ['a']])
  })
})

describe('slotsToOrders', () => {
  it('numera a partir de 1, o slot inteiro com o mesmo número', () => {
    const orders = slotsToOrders([['a'], ['b', 'c']])
    expect([...orders]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 2],
    ])
  })
})

describe('joinRotation', () => {
  const slots = buildSlots(templates)

  it('ficha nova sem grupo vai para o fim', () => {
    expect(joinRotation(slots, 'livre', null, groupOf)).toEqual([...slots, ['livre']])
  })

  it('ficha com grupo existente entra no slot do grupo', () => {
    expect(joinRotation(slots, 'livre', 'perna', groupOf)).toEqual([
      ['peito'],
      ['ombro'],
      ['costas'],
      ['pernaA', 'pernaB', 'livre'],
    ])
  })

  it('ficha sozinha que ganha um grupo novo fica no mesmo lugar', () => {
    expect(joinRotation(slots, 'ombro', 'superior', groupOf)).toBe(slots)
  })

  it('ficha que sai de um grupo compartilhado vai para o fim', () => {
    expect(joinRotation(slots, 'pernaB', null, groupOf)).toEqual([
      ['peito'],
      ['ombro'],
      ['costas'],
      ['pernaA'],
      ['pernaB'],
    ])
  })

  it('ficha sozinha que entra num grupo existente sai do seu slot', () => {
    expect(joinRotation(slots, 'peito', 'perna', groupOf)).toEqual([
      ['ombro'],
      ['costas'],
      ['pernaA', 'pernaB', 'peito'],
    ])
  })

  it('não muda nada se a ficha já está no slot do seu grupo', () => {
    expect(joinRotation(slots, 'pernaA', 'perna', groupOf)).toBe(slots)
  })
})

describe('removeFromSlots', () => {
  it('remove a ficha e descarta slots vazios', () => {
    expect(removeFromSlots([['a'], ['b', 'c']], 'a')).toEqual([['b', 'c']])
    expect(removeFromSlots([['a'], ['b', 'c']], 'b')).toEqual([['a'], ['c']])
  })
})

describe('moveSlot', () => {
  const slots = [['a'], ['b'], ['c']]
  it('troca com o vizinho', () => {
    expect(moveSlot(slots, 0, 1)).toEqual([['b'], ['a'], ['c']])
    expect(moveSlot(slots, 2, -1)).toEqual([['a'], ['c'], ['b']])
  })
  it('ignora movimentos para fora da lista', () => {
    expect(moveSlot(slots, 0, -1)).toBe(slots)
    expect(moveSlot(slots, 2, 1)).toBe(slots)
  })
})

describe('normalizeGroup', () => {
  it('normaliza espaços e maiúsculas; vazio vira null', () => {
    expect(normalizeGroup('  Perna ')).toBe('perna')
    expect(normalizeGroup('   ')).toBeNull()
    expect(normalizeGroup(null)).toBeNull()
  })
})
