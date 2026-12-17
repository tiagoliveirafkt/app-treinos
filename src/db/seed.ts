import { newRow } from './rows.ts'
import type { Exercise, ExerciseData, Location, WorkoutTemplate } from './types.ts'

type SeedExercise = Pick<ExerciseData, 'name' | 'primaryMuscle' | 'equipment'> &
  Partial<ExerciseData>

const GYM: Location[] = ['gym']
const ANYWHERE: Location[] = ['gym', 'home', 'outdoor']
const OUTDOOR_GYM: Location[] = ['gym', 'outdoor']

/** Biblioteca inicial: exercícios comuns da rotação; o usuário edita ou arquiva. */
const EXERCISES: SeedExercise[] = [
  // Peito
  { name: 'Supino reto com barra', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Supino inclinado com halteres', primaryMuscle: 'peito', secondaryMuscles: ['ombro', 'triceps'], equipment: 'halter' },
  { name: 'Crucifixo na máquina', primaryMuscle: 'peito', equipment: 'maquina' },
  { name: 'Crossover', primaryMuscle: 'peito', equipment: 'polia' },
  { name: 'Flexão de braço', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'nenhum', measureType: 'reps', usesBodyweight: true, locations: ANYWHERE },
  { name: 'Mergulho nas paralelas', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'paralelas', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'outdoor'] },
  // Tríceps
  { name: 'Tríceps na polia', primaryMuscle: 'triceps', equipment: 'polia' },
  { name: 'Tríceps testa', primaryMuscle: 'triceps', equipment: 'barra' },
  { name: 'Tríceps francês com halter', primaryMuscle: 'triceps', equipment: 'halter' },
  // Ombro
  { name: 'Desenvolvimento com halteres', primaryMuscle: 'ombro', secondaryMuscles: ['triceps'], equipment: 'halter' },
  { name: 'Desenvolvimento militar com barra', primaryMuscle: 'ombro', secondaryMuscles: ['triceps'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Elevação lateral', primaryMuscle: 'ombro', equipment: 'halter' },
  { name: 'Crucifixo inverso na máquina', primaryMuscle: 'ombro', secondaryMuscles: ['costas'], equipment: 'maquina' },
  { name: 'Encolhimento com halteres', primaryMuscle: 'trapezio', equipment: 'halter' },
  // Costas
  { name: 'Barra fixa', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'barra_fixa', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'outdoor'] },
  { name: 'Puxada frontal', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'polia' },
  { name: 'Remada curvada com barra', primaryMuscle: 'costas', secondaryMuscles: ['biceps', 'lombar'], equipment: 'barra' },
  { name: 'Remada baixa', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'polia' },
  { name: 'Remada unilateral com halter', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'halter' },
  // Bíceps
  { name: 'Rosca direta com barra', primaryMuscle: 'biceps', secondaryMuscles: ['antebraco'], equipment: 'barra' },
  { name: 'Rosca alternada', primaryMuscle: 'biceps', equipment: 'halter' },
  { name: 'Rosca martelo', primaryMuscle: 'biceps', secondaryMuscles: ['antebraco'], equipment: 'halter' },
  { name: 'Rosca Scott na máquina', primaryMuscle: 'biceps', equipment: 'maquina' },
  // Perna
  { name: 'Agachamento livre', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo', 'posterior'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Leg press', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo'], equipment: 'maquina' },
  { name: 'Cadeira extensora', primaryMuscle: 'quadriceps', equipment: 'maquina' },
  { name: 'Mesa flexora', primaryMuscle: 'posterior', equipment: 'maquina' },
  { name: 'Stiff', primaryMuscle: 'posterior', secondaryMuscles: ['gluteo', 'lombar'], equipment: 'barra' },
  { name: 'Afundo com halteres', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo'], equipment: 'halter' },
  { name: 'Elevação pélvica', primaryMuscle: 'gluteo', secondaryMuscles: ['posterior'], equipment: 'barra' },
  { name: 'Cadeira adutora', primaryMuscle: 'adutores', equipment: 'maquina' },
  { name: 'Panturrilha em pé', primaryMuscle: 'panturrilha', equipment: 'maquina' },
]

/**
 * Exercícios de core da especificação (Bloco de core), com categoria e exigências.
 * `aliases` são nomes antigos do mesmo exercício: na migração do banco, um exercício
 * já existente com um desses nomes recebe os campos de core em vez de ser duplicado.
 */
export const CORE_EXERCISES: (SeedExercise & { aliases?: string[] })[] = [
  // Isometria e anti-extensão
  { name: 'Tuck front lever (hold)', aliases: ['Front lever tuck'], primaryMuscle: 'core', secondaryMuscles: ['costas'], equipment: 'barra_fixa', measureType: 'time', usesBodyweight: true, locations: OUTDOOR_GYM, coreCategory: 'isometric', demands: ['grip', 'shoulders'], isSkill: true, techniqueNote: 'Rumo ao front lever: ombros deprimidos, braços estendidos' },
  { name: 'Tuck front lever (negativas)', primaryMuscle: 'core', secondaryMuscles: ['costas'], equipment: 'barra_fixa', measureType: 'reps', defaultReps: 5, usesBodyweight: true, locations: OUTDOOR_GYM, coreCategory: 'isometric', demands: ['grip', 'shoulders'], isSkill: true },
  { name: 'L na barra', primaryMuscle: 'core', equipment: 'barra_fixa', measureType: 'time', usesBodyweight: true, locations: OUTDOOR_GYM, coreCategory: 'isometric', demands: ['grip', 'shoulders'], isSkill: true },
  { name: 'L-sit', primaryMuscle: 'core', secondaryMuscles: ['triceps'], equipment: 'paralelas', measureType: 'time', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'isometric', demands: ['triceps'], isSkill: true },
  { name: 'Canoinha (hollow hold)', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'time', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'isometric' },
  { name: 'Prancha RKC', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'time', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'isometric' },
  { name: 'Prancha padrão', aliases: ['Prancha'], primaryMuscle: 'core', equipment: 'nenhum', measureType: 'time', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'isometric' },
  // Alavanca longa e excêntricos
  { name: 'Dragon flag', primaryMuscle: 'core', equipment: 'banco', measureType: 'reps', defaultReps: 5, usesBodyweight: true, locations: ['gym', 'home'], coreCategory: 'long_lever', demands: ['hip_flexors'], minDaysBetween: 2, maxPerWeek: 2, techniqueNote: 'Muito pesado: no máximo 2 vezes por semana' },
  { name: 'Leg raises no banco romano', primaryMuscle: 'core', equipment: 'banco_romano', measureType: 'reps', usesBodyweight: true, locations: GYM, coreCategory: 'long_lever', demands: ['hip_flexors', 'grip'] },
  { name: 'Elevação de pernas na barra', primaryMuscle: 'core', equipment: 'barra_fixa', measureType: 'reps', usesBodyweight: true, locations: OUTDOOR_GYM, coreCategory: 'long_lever', demands: ['hip_flexors', 'grip'] },
  { name: 'Tesoura (flutter kicks)', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'time', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'long_lever', demands: ['hip_flexors'] },
  { name: 'Estrela', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'reps', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'long_lever', demands: ['hip_flexors'] },
  // Oblíquos e rotação
  { name: 'Mão no tornozelo (toes to toes)', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'reps', defaultReps: 20, usesBodyweight: true, locations: ANYWHERE, coreCategory: 'obliques' },
  { name: 'Rotação com peso (russian twist)', primaryMuscle: 'core', equipment: 'halter', measureType: 'load_reps', defaultReps: 20, locations: ['gym', 'home'], coreCategory: 'obliques' },
  // Clássicos e sobrecarga
  { name: 'Abdominal na máquina deitado (Gym80 3034)', primaryMuscle: 'core', equipment: 'maquina', measureType: 'load_reps', locations: GYM, coreCategory: 'classic' },
  { name: 'Abdômen infra (elevação de quadril)', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'reps', usesBodyweight: true, locations: ANYWHERE, coreCategory: 'classic' },
  { name: 'Curtinho', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'reps', defaultReps: 20, usesBodyweight: true, locations: ANYWHERE, coreCategory: 'classic' },
  { name: 'Abdominal normal', primaryMuscle: 'core', equipment: 'nenhum', measureType: 'reps', defaultReps: 20, usesBodyweight: true, locations: ANYWHERE, coreCategory: 'classic' },
]

type SeedTemplate = Pick<WorkoutTemplate, 'name' | 'rotationOrder' | 'rotationGroup' | 'coreFocus' | 'coreAvoidDemands'>

/** Fichas da rotação com o foco de core da especificação (Foco por ficha). */
export const TEMPLATES: SeedTemplate[] = [
  { name: 'Peito e tríceps', rotationOrder: 1, rotationGroup: null, coreFocus: ['obliques'], coreAvoidDemands: ['triceps'] },
  { name: 'Ombro', rotationOrder: 2, rotationGroup: null, coreFocus: ['long_lever'], coreAvoidDemands: ['shoulders'] },
  { name: 'Costas e bíceps', rotationOrder: 3, rotationGroup: null, coreFocus: ['classic', 'isometric'], coreAvoidDemands: ['grip'] },
  { name: 'Perna A', rotationOrder: 4, rotationGroup: 'perna', coreFocus: ['long_lever', 'isometric'], coreAvoidDemands: [] },
  { name: 'Perna B', rotationOrder: 4, rotationGroup: 'perna', coreFocus: ['classic', 'isometric'], coreAvoidDemands: [] },
]

export function exerciseDefaults(): ExerciseData {
  return {
    name: '',
    primaryMuscle: 'peito',
    secondaryMuscles: [],
    equipment: null,
    locations: GYM,
    measureType: 'load_reps',
    defaultReps: 12,
    usesBodyweight: false,
    barWeightKg: null,
    techniqueNote: null,
    machineSetting: null,
    restTargetSec: null,
    coreCategory: null,
    demands: [],
    isSkill: false,
    minDaysBetween: null,
    maxPerWeek: null,
    archived: false,
  }
}

/** Exercício de core completo (sem `aliases`), pronto para gravar. */
export function coreExerciseData(seed: (typeof CORE_EXERCISES)[number]): ExerciseData {
  const { aliases: _aliases, ...data } = seed
  return { ...exerciseDefaults(), ...data }
}

/** Dados criados uma única vez, quando o banco local nasce. */
export function buildSeed(now: string): { exercises: Exercise[]; templates: WorkoutTemplate[] } {
  return {
    exercises: [
      ...EXERCISES.map((e) => newRow({ ...exerciseDefaults(), ...e }, now)),
      ...CORE_EXERCISES.map((e) => newRow(coreExerciseData(e), now)),
    ],
    templates: TEMPLATES.map((t) => newRow(t, now)),
  }
}
