import { describe, expect, it } from 'vitest'
import { newRow } from '../db/rows.ts'
import { exerciseDefaults } from '../db/seed.ts'
import type { ExerciseData } from '../db/types.ts'
import { EMPTY_FILTER, filterExercises, foldText } from './exerciseFilter.ts'

const ex = (data: Partial<ExerciseData>) => newRow({ ...exerciseDefaults(), ...data })

const list = [
  ex({ name: 'Tríceps na polia', primaryMuscle: 'triceps', equipment: 'polia' }),
  ex({ name: 'Supino reto', primaryMuscle: 'peito', secondaryMuscles: ['triceps'], equipment: 'barra' }),
  ex({ name: 'Flexão de braço', primaryMuscle: 'peito', equipment: 'nenhum', locations: ['gym', 'home', 'outdoor'] }),
  ex({ name: 'Crucifixo antigo', primaryMuscle: 'peito', archived: true }),
]
const names = (filter: Partial<typeof EMPTY_FILTER>) =>
  filterExercises(list, { ...EMPTY_FILTER, ...filter }).map((e) => e.name)

describe('filterExercises', () => {
  it('ordena por nome e esconde arquivados', () => {
    expect(names({})).toEqual(['Flexão de braço', 'Supino reto', 'Tríceps na polia'])
  })

  it('mostra arquivados quando pedido', () => {
    expect(names({ showArchived: true })).toContain('Crucifixo antigo')
  })

  it('busca sem acento e por várias palavras', () => {
    expect(names({ query: 'triceps' })).toEqual(['Tríceps na polia'])
    expect(names({ query: 'flexao braco' })).toEqual(['Flexão de braço'])
  })

  it('grupo muscular casa com o principal ou um secundário', () => {
    expect(names({ muscle: 'triceps' })).toEqual(['Supino reto', 'Tríceps na polia'])
  })

  it('filtra por local e equipamento', () => {
    expect(names({ location: 'home' })).toEqual(['Flexão de braço'])
    expect(names({ equipment: 'barra' })).toEqual(['Supino reto'])
  })

  it('ignora excluídos', () => {
    const deleted = { ...ex({ name: 'Apagado' }), deletedAt: '2026-01-01T00:00:00Z' }
    expect(filterExercises([deleted], EMPTY_FILTER)).toEqual([])
  })
})

describe('foldText', () => {
  it('tira acentos e maiúsculas', () => {
    expect(foldText(' Elevação Pélvica ')).toBe('elevacao pelvica')
  })
})
