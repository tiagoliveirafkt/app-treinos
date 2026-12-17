import { useNavigate } from 'react-router'

/**
 * Volta para a tela anterior do app (mantendo filtros e rolagem).
 * Se a tela foi aberta direto por um link, vai para `fallback` em vez de sair do app.
 */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate(fallback, { replace: true })
  }
}
