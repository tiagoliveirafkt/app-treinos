import { NavLink, useLocation } from 'react-router'
import { TABS } from '../app/tabs.tsx'

export function TabBar() {
  const { pathname } = useLocation()
  // O treino em andamento faz parte da aba Hoje.
  const isActiveTab = (path: string, isActive: boolean) =>
    path === '/' ? pathname === '/' || pathname.startsWith('/treino') : isActive

  return (
    <nav
      aria-label="Navegação principal"
      className="border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => (
          <li key={tab.path}>
            <NavLink
              to={tab.path}
              end={tab.path === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  isActiveTab(tab.path, isActive) ? 'text-emerald-400' : 'text-zinc-400 active:text-zinc-200'
                }`
              }
            >
              {tab.icon}
              <span>{tab.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
