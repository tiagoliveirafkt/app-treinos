import type { Location, MeasureType } from './types.ts'

/** Grupos musculares: a chave é guardada no banco, o rótulo aparece na tela. */
export const MUSCLES: Record<string, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombro: 'Ombro',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  trapezio: 'Trapézio',
  abdomen: 'Abdômen',
  lombar: 'Lombar',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior de coxa',
  gluteo: 'Glúteo',
  panturrilha: 'Panturrilha',
  adutores: 'Adutores',
}

export const EQUIPMENT: Record<string, string> = {
  barra: 'Barra',
  halter: 'Halter',
  maquina: 'Máquina',
  polia: 'Polia',
  kettlebell: 'Kettlebell',
  elastico: 'Elástico',
  barra_fixa: 'Barra fixa',
  paralelas: 'Paralelas',
  argolas: 'Argolas',
  banco: 'Banco',
  nenhum: 'Nenhum',
}

export const LOCATIONS: Record<Location, string> = {
  gym: 'Academia',
  home: 'Casa',
  outdoor: 'Rua',
}

export const MEASURE_TYPES: Record<MeasureType, string> = {
  load_reps: 'Carga e reps',
  reps: 'Reps',
  time: 'Tempo',
}

export const muscleLabel = (key: string) => MUSCLES[key] ?? key
export const equipmentLabel = (key: string | null) => (key ? (EQUIPMENT[key] ?? key) : null)
