import { describe, expect, it } from 'vitest'
import { dropIndex, moveItem, shiftFor } from './reorder.ts'

describe('moveItem', () => {
  it('move para baixo e para cima sem mudar a lista original', () => {
    const list = ['a', 'b', 'c', 'd']
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(list, 3, 1)).toEqual(['a', 'd', 'b', 'c'])
    expect(list).toEqual(['a', 'b', 'c', 'd'])
  })

  it('limita o destino às pontas e ignora origem inválida', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 9)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b', 'c'], 2, -3)).toEqual(['c', 'a', 'b'])
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b'])
  })
})

describe('dropIndex', () => {
  const centers = [50, 130, 210, 290] // itens de 72 px com 8 px de espaço

  it('fica no lugar enquanto não cruza o centro do vizinho', () => {
    expect(dropIndex(centers, 1, 130)).toBe(1)
    expect(dropIndex(centers, 1, 205)).toBe(1)
    expect(dropIndex(centers, 1, 55)).toBe(1)
  })

  it('desce ou sobe quantas posições o centro cruzou', () => {
    expect(dropIndex(centers, 1, 211)).toBe(2)
    expect(dropIndex(centers, 1, 400)).toBe(3)
    expect(dropIndex(centers, 2, 49)).toBe(0)
    expect(dropIndex(centers, 3, 200)).toBe(2)
  })
})

describe('shiftFor', () => {
  it('quem fica entre a origem e o destino anda uma posição', () => {
    // arrastando o 0 até o 2: o 1 e o 2 sobem
    expect([0, 1, 2, 3].map((i) => shiftFor(i, 0, 2, 80))).toEqual([0, -80, -80, 0])
    // arrastando o 3 até o 1: o 1 e o 2 descem
    expect([0, 1, 2, 3].map((i) => shiftFor(i, 3, 1, 80))).toEqual([0, 80, 80, 0])
    expect([0, 1, 2].map((i) => shiftFor(i, 1, 1, 80))).toEqual([0, 0, 0])
  })
})
