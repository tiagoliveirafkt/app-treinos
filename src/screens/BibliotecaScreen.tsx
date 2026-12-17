import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'

export function BibliotecaScreen() {
  return (
    <>
      <ScreenHeader title="Biblioteca" subtitle="Exercícios e fichas" />
      <Placeholder phase={2}>
        Lista de exercícios com filtros por grupo muscular, local e equipamento; criação e edição
        de exercícios e fichas.
      </Placeholder>
    </>
  )
}
