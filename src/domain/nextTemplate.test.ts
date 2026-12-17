import { describe, expect, it } from 'vitest'
import { nextTemplateId } from './rotation.ts'

const t = (id: string, rotationOrder: number | null, rotationGroup: string | null = null) => ({
  id,
  name: id,
  rotationOrder,
  rotationGroup,
  deletedAt: null,
})
const templates = [t('peito', 1), t('ombro', 2), t('costas', 3), t('pernaA', 4, 'perna'), t('pernaB', 4, 'perna'), t('extra', null)]

let day = 0
const s = (templateId: string | null, deletedAt: string | null = null) => ({
  templateId,
  startedAt: `2026-12-${String(++day).padStart(2, '0')}T18:00:00.000Z`,
  deletedAt,
})

describe('nextTemplateId', () => {
  it('sem histórico começa pela primeira ficha', () => {
    expect(nextTemplateId(templates, [])).toBe('peito')
  })

  it('segue a rotação a partir do último treino', () => {
    day = 0
    expect(nextTemplateId(templates, [s('peito')])).toBe('ombro')
    day = 0
    expect(nextTemplateId(templates, [s('peito'), s('ombro'), s('costas')])).toBe('pernaA')
  })

  it('alterna Perna A e B a cada rodada', () => {
    day = 0
    const history = [s('costas'), s('pernaA'), s('peito'), s('ombro'), s('costas')]
    expect(nextTemplateId(templates, history)).toBe('pernaB')
    expect(nextTemplateId(templates, [...history, s('pernaB'), s('peito'), s('ombro'), s('costas')])).toBe('pernaA')
  })

  it('depois da perna volta ao começo', () => {
    day = 0
    expect(nextTemplateId(templates, [s('pernaB')])).toBe('peito')
  })

  it('ignora treino livre, ficha fora da rotação e sessões excluídas', () => {
    day = 0
    expect(nextTemplateId(templates, [s('peito'), s(null), s('extra'), s('ombro', '2026-12-31T00:00:00Z')])).toBe('ombro')
  })

  it('sem fichas na rotação não sugere nada', () => {
    expect(nextTemplateId([t('a', null)], [])).toBeNull()
  })
})
