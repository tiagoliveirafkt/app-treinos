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

/** Inteiro ou com uma casa, com separador de milhar: "1.234", "82,5". */
export function formatNumber(n: number, fractionDigits = 1): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: fractionDigits })
}

/** Variação relativa como texto: "+12%", "−5%", "0%". */
export function formatChange(change: number): string {
  const pct = Math.round(change * 100)
  if (pct === 0) return '0%'
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`
}

/** Fração como porcentagem inteira: 0,853 → "85%". */
export const formatPercent = (fraction: number) => `${Math.round(fraction * 100)}%`
