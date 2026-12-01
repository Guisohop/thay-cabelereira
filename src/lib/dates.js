// Datas no fuso do navegador. A semana começa na segunda-feira.

export const startOfDay = (d) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const startOfWeek = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7))

export const parseISODate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

// Soma meses sem estourar o dia (31 de janeiro + 1 mês = 28 ou 29 de fevereiro)
export const addMonths = (d, n) => {
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()
  x.setDate(Math.min(d.getDate(), last))
  return x
}

// Semanas (de segunda a domingo) que cobrem o mês, incluindo os dias vizinhos
export function monthGrid(anchor) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)
  const start = startOfWeek(first)
  const end = addDays(startOfWeek(last), 7)
  const weeks = []
  for (let d = start; d < end; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
  }
  return weeks
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const fmt = (d, opts) => d.toLocaleDateString('pt-BR', opts)
const short = (d) => fmt(d, { month: 'short' }).replace('.', '')

export const weekdayName = (d) => cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))

export function titleFor(view, anchor) {
  if (view === 'dia') return weekdayName(anchor)
  if (view === 'mes') return cap(fmt(anchor, { month: 'long', year: 'numeric' }))
  if (view === 'lista') return 'Próximos agendamentos'
  const a = startOfWeek(anchor)
  const b = addDays(a, 6)
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} a ${b.getDate()} de ${fmt(b, { month: 'long' })} de ${b.getFullYear()}`
  }
  if (a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()} de ${short(a)} a ${b.getDate()} de ${short(b)} de ${b.getFullYear()}`
  }
  return `${a.getDate()} de ${short(a)} de ${a.getFullYear()} a ${b.getDate()} de ${short(b)} de ${b.getFullYear()}`
}
