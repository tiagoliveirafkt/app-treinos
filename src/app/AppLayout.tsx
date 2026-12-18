import { Outlet } from 'react-router'
import { TabBar } from '../components/TabBar.tsx'
import { PwaPrompt } from '../components/PwaPrompt.tsx'
import { RestTimerBar } from '../components/RestTimerBar.tsx'

export function AppLayout() {
  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <main className="flex-1 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
        <Outlet />
      </main>
      <PwaPrompt />
      <RestTimerBar />
      <TabBar />
    </div>
  )
}
