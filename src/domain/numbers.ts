/** Lê números digitados no padrão brasileiro ("2,5") ou com ponto. Vazio ou inválido = null. */
export function parseDecimal(text: string): number | null {
  const cleaned = text.trim().replace(',', '.')
  if (cleaned === '') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** Mostra um número no padrão brasileiro, sem zeros à toa ("2,5", "20"). */
export function formatDecimal(n: number | null | undefined): string {
  if (n === null || n === undefined) return ''
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}
