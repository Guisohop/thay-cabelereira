export const pad = (n) => String(n).padStart(2, '0')

export const toISODate = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const money = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const toMin = (t) => {
  const [h, m] = t.split(':')
  return Number(h) * 60 + Number(m)
}

export const fmtMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`

export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

export const onlyDigits = (s) => (s || '').replace(/\D/g, '')

// Telefone brasileiro: se vier sem DDI (10 ou 11 dígitos), adiciona 55
export const waNumber = (phone) => {
  const d = onlyDigits(phone)
  return d.length <= 11 ? `55${d}` : d
}

export const waLink = (number, text) =>
  `https://wa.me/${onlyDigits(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const maskPhone = (v) => {
  const d = onlyDigits(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
