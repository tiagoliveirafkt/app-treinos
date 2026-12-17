import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useGoBack } from '../app/useGoBack.ts'
import { ExercisePicker } from '../components/ExercisePicker.tsx'
import { ExerciseSummary } from '../components/ExerciseSummary.tsx'
import { BackHeader, Button, Chip, EmptyState, Field, IconButton, TextInput, Toggle } from '../components/ui.tsx'
import { CORE_CATEGORIES, DEMANDS } from '../db/catalog.ts'
import { useExercises } from '../db/exercises.ts'
import {
  addExerciseToTemplate,
  deleteTemplate,
  moveTemplateExercise,
  removeTemplateExercise,
  renameTemplate,
  setPlannedSets,
  setTemplateRotation,
  useTemplate,
  updateTemplateCore,
  useTemplateItems,
} from '../db/templates.ts'
import type { CoreCategory, Demand, WorkoutTemplate } from '../db/types.ts'

const toggleIn = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

const BACK = '/biblioteca/fichas'

export function FichaEditScreen() {
  const { id } = useParams()
  const template = useTemplate(id)

  if (template === undefined) return null // carregando
  if (template === null) {
    return (
      <>
        <BackHeader to={BACK} title="Ficha" />
        <EmptyState>Ficha não encontrada.</EmptyState>
      </>
    )
  }
  return <FichaEditor key={template.id} template={template} />
}

function FichaEditor({ template }: { template: WorkoutTemplate }) {
  const items = useTemplateItems(template.id)
  const exercises = useExercises()
  const goBack = useGoBack(BACK)
  const [name, setName] = useState(template.name)
  const [group, setGroup] = useState(template.rotationGroup ?? '')
  const [picking, setPicking] = useState(false)

  const exerciseById = useMemo(() => new Map((exercises ?? []).map((e) => [e.id, e])), [exercises])
  const inRotation = template.rotationOrder !== null
  const selectedIds = useMemo(() => new Set((items ?? []).map((i) => i.exerciseId)), [items])

  async function togglePicked(exerciseId: string) {
    const existing = items?.find((i) => i.exerciseId === exerciseId)
    if (existing) await removeTemplateExercise(existing.id)
    else await addExerciseToTemplate(template.id, exerciseId)
  }

  async function remove() {
    if (!window.confirm(`Excluir a ficha "${template.name}"? Os treinos já feitos não são apagados.`)) return
    await deleteTemplate(template.id)
    goBack()
  }

  return (
    <>
      <BackHeader to={BACK} title={template.name} />
      <div className="space-y-5">
        <Field label="Nome">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => (name.trim() ? renameTemplate(template.id, name) : setName(template.name))}
          />
        </Field>

        <section className="space-y-3 rounded-2xl bg-zinc-900 p-4">
          <Toggle
            checked={inRotation}
            onChange={(on) => setTemplateRotation(template.id, on, group)}
            label="Faz parte da rotação"
            description={inRotation ? `Posição ${template.rotationOrder} na rotação` : undefined}
          />
          {inRotation && (
            <Field
              label="Alterna com (grupo)"
              hint="Fichas com o mesmo grupo dividem o lugar na rotação e se alternam, como Perna A e Perna B."
            >
              <TextInput
                placeholder="Ex.: perna"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                onBlur={() => setTemplateRotation(template.id, true, group)}
              />
            </Field>
          )}
        </section>

        <section className="space-y-3 rounded-2xl bg-zinc-900 p-4">
          <div>
            <h2 className="font-medium">Core do dia</h2>
            <p className="text-xs text-zinc-500">A sugestão de core prioriza estas categorias e completa com as outras.</p>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-300">Foco</p>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(CORE_CATEGORIES) as [CoreCategory, string][]).map(([key, label]) => (
                <Chip
                  key={key}
                  selected={template.coreFocus.includes(key)}
                  onClick={() => updateTemplateCore(template.id, { coreFocus: toggleIn(template.coreFocus, key) })}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-zinc-300">Evitar no core final</p>
            <p className="mb-1.5 text-xs text-zinc-500">O que esta ficha já cansou. Exercícios de habilidade no início não são afetados.</p>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(DEMANDS) as [Demand, string][]).map(([key, label]) => (
                <Chip
                  key={key}
                  selected={template.coreAvoidDemands.includes(key)}
                  onClick={() =>
                    updateTemplateCore(template.id, { coreAvoidDemands: toggleIn(template.coreAvoidDemands, key) })
                  }
                >
                  {label}
                </Chip>
              ))}
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-zinc-400">Exercícios</h2>
          {items !== undefined && items.length === 0 ? (
            <EmptyState>Nenhum exercício ainda.</EmptyState>
          ) : (
            <ol className="space-y-2">
              {(items ?? []).map((item, i) => {
                const exercise = exerciseById.get(item.exerciseId)
                return (
                  <li key={item.id} className="rounded-2xl bg-zinc-900 p-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 w-5 shrink-0 text-center text-sm font-semibold text-zinc-500">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        {exercise ? <ExerciseSummary exercise={exercise} /> : <span className="text-zinc-500">Exercício removido</span>}
                      </div>
                      <IconButton label="Remover da ficha" onClick={() => removeTemplateExercise(item.id)} className="-mt-1.5 -mr-1">
                        ×
                      </IconButton>
                    </div>
                    <div className="mt-2 flex items-center gap-1 pl-7">
                      <span className="mr-1 text-sm text-zinc-400">Séries</span>
                      <IconButton
                        label="Menos uma série"
                        disabled={item.plannedSets <= 1}
                        onClick={() => setPlannedSets(item.id, item.plannedSets - 1)}
                        className="bg-zinc-800"
                      >
                        −
                      </IconButton>
                      <span className="w-8 text-center text-lg font-semibold tabular-nums">{item.plannedSets}</span>
                      <IconButton
                        label="Mais uma série"
                        disabled={item.plannedSets >= 10}
                        onClick={() => setPlannedSets(item.id, item.plannedSets + 1)}
                        className="bg-zinc-800"
                      >
                        +
                      </IconButton>
                      <span className="flex-1" />
                      <IconButton label="Subir" disabled={i === 0} onClick={() => moveTemplateExercise(item.id, -1)}>
                        ↑
                      </IconButton>
                      <IconButton
                        label="Descer"
                        disabled={i === (items?.length ?? 0) - 1}
                        onClick={() => moveTemplateExercise(item.id, 1)}
                      >
                        ↓
                      </IconButton>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          <Button variant="secondary" className="mt-3 w-full" onClick={() => setPicking(true)}>
            + Adicionar exercício
          </Button>
        </section>

        <Button variant="danger" className="w-full" onClick={remove}>
          Excluir ficha
        </Button>
      </div>

      {picking && (
        <ExercisePicker
          exercises={exercises ?? []}
          selectedIds={selectedIds}
          onToggle={togglePicked}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}
