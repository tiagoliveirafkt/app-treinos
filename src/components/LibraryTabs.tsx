import { NavLink } from 'react-router'

/** Alterna entre Exercícios e Fichas dentro da aba Biblioteca. */
export function LibraryTabs() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400 active:text-zinc-200'
    }`
  return (
    <nav aria-label="Biblioteca" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-zinc-900 p-1">
      <NavLink to="/biblioteca" end className={tab}>
        Exercícios
      </NavLink>
      <NavLink to="/biblioteca/fichas" className={tab}>
        Fichas
      </NavLink>
    </nav>
  )
}
