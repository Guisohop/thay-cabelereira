import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useCatalog } from '../lib/catalog'
import { Icon } from '../components/Icons'
import { toISODate, money, toMin, fmtMin, maskPhone, onlyDigits, waLink } from '../lib/utils'
import './booking.css'

const PERIODS = [
  ['Manhã', 0, 720],
  ['Tarde', 720, 1080],
  ['Noite', 1080, 1440],
]

const longDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

function TicketRow({ label, value }) {
  return (
    <div className="ticket__row">
      <dt>{label}</dt>
      <dd className={value ? '' : 'ticket__empty'}>{value || 'A escolher'}</dd>
    </div>
  )
}

// A "comanda": resumo que vai sendo preenchido conforme o cliente escolhe.
function Ticket({ title, service, professional, date, slot, children }) {
  return (
    <aside className="ticket" aria-label="Resumo do agendamento">
      <div className="ticket__top">
        <h3 className="ticket__title">{title}</h3>
        <dl>
          <TicketRow label="Serviço" value={service && `${service.name} (${service.duration_min} min)`} />
          <TicketRow label="Profissional" value={professional?.name} />
          <TicketRow label="Dia" value={date && longDate(date)} />
          <TicketRow label="Horário" value={slot !== null && slot !== undefined ? fmtMin(slot) : null} />
        </dl>
      </div>
      <div className="ticket__cut" aria-hidden="true" />
      <div className="ticket__bottom">
        <div className="ticket__total">
          <span>Total</span>
          <strong>{service ? money(service.price) : '—'}</strong>
        </div>
        <p className="ticket__note">O pagamento é feito no salão.</p>
        {children}
      </div>
    </aside>
  )
}

export default function Booking() {
  const { loading, errorText, settings, services, professionals, links, hours, whatsapp, pendingService } =
    useCatalog()

  const [service, setService] = useState(null)
  const [professional, setProfessional] = useState(null)
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState([])
  const [slot, setSlot] = useState(null) // minutos desde 00:00
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState(null)

  const prosFor = (s) => {
    const ids = new Set(links.filter((l) => l.service_id === s.id).map((l) => l.professional_id))
    return professionals.filter((p) => ids.has(p.id))
  }

  const pickService = (s) => {
    const list = prosFor(s)
    setService(s)
    setProfessional(list.length === 1 ? list[0] : list.find((p) => p.id === professional?.id) || null)
    setSlot(null)
    setFormError('')
  }

  // Serviço escolhido na tabela de preços
  useEffect(() => {
    if (!pendingService) return
    const s = services.find((x) => x.id === pendingService.id)
    if (s) pickService(s)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingService])

  const availablePros = useMemo(() => (service ? prosFor(service) : []), [service, professionals, links])

  // Dias do calendário (a partir de hoje)
  const days = useMemo(() => {
    const n = settings?.max_days_ahead ?? 30
    return Array.from({ length: n + 1 }, (_, i) => {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() + i)
      return {
        iso: toISODate(d),
        weekday: d.getDay(),
        dow: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
        num: d.getDate(),
        mon: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        today: i === 0,
      }
    })
  }, [settings])

  const workingDays = useMemo(
    () => new Set(hours.filter((h) => professional && h.professional_id === professional.id).map((h) => h.weekday)),
    [hours, professional]
  )

  // Se trocar de profissional e o dia escolhido não for dia de trabalho dele, limpa o dia
  useEffect(() => {
    if (date && !workingDays.has(new Date(`${date}T00:00:00`).getDay())) setDate('')
  }, [workingDays])

  // Horários ocupados do profissional no dia
  useEffect(() => {
    setSlot(null)
    setBusy([])
    if (!professional || !date || !supabase) return
    let alive = true
    supabase
      .rpc('busy_slots', {
        p_professional: professional.id,
        p_from: new Date(`${date}T00:00:00`).toISOString(),
        p_to: new Date(`${date}T23:59:59`).toISOString(),
      })
      .then(({ data }) => alive && setBusy(data || []))
    return () => {
      alive = false
    }
  }, [professional, date])

  const slots = useMemo(() => {
    if (!professional || !service || !date || !settings) return []
    const day = new Date(`${date}T00:00:00`)
    const step = settings.slot_step_min
    const now = new Date()
    const out = []
    hours
      .filter((h) => h.professional_id === professional.id && h.weekday === day.getDay())
      .forEach((h) => {
        const end = toMin(h.end_time)
        for (let m = toMin(h.start_time); m + service.duration_min <= end; m += step) {
          const s = new Date(day.getTime() + m * 60000)
          const e = new Date(s.getTime() + service.duration_min * 60000)
          if (s <= now) continue
          if (!busy.some((b) => new Date(b.starts_at) < e && new Date(b.ends_at) > s)) out.push(m)
        }
      })
    return out.sort((a, b) => a - b)
  }, [professional, service, date, settings, hours, busy])

  async function submit(e) {
    e.preventDefault()
    setFormError('')
    if (name.trim().length < 2) return setFormError('Informe seu nome.')
    if (onlyDigits(phone).length < 10) return setFormError('Informe um WhatsApp válido, com DDD.')
    setSaving(true)
    const starts = new Date(new Date(`${date}T00:00:00`).getTime() + slot * 60000)
    const ends = new Date(starts.getTime() + service.duration_min * 60000)
    const { error } = await supabase.from('appointments').insert({
      professional_id: professional.id,
      service_id: service.id,
      customer_name: name.trim(),
      customer_phone: onlyDigits(phone),
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
    })
    setSaving(false)
    if (error) {
      if (error.code === '23P01') {
        setFormError('Esse horário acabou de ser ocupado. Escolha outro.')
        setSlot(null)
        const { data } = await supabase.rpc('busy_slots', {
          p_professional: professional.id,
          p_from: new Date(`${date}T00:00:00`).toISOString(),
          p_to: new Date(`${date}T23:59:59`).toISOString(),
        })
        setBusy(data || [])
      } else {
        setFormError('Não foi possível agendar. Tente de novo ou chame no WhatsApp.')
      }
      return
    }
    setDone({ service, professional, date, slot, name: name.trim() })
  }

  const header = (
    <>
      <h2 className="section__title">Agende seu horário</h2>
      <p className="section__lead">Escolha o serviço, o profissional e o horário. Leva menos de um minuto.</p>
    </>
  )

  // Tela de confirmação
  if (done) {
    const text =
      `Olá! Acabei de agendar pelo site:\n` +
      `Serviço: ${done.service.name}\n` +
      `Profissional: ${done.professional.name}\n` +
      `Dia: ${longDate(done.date)}, às ${fmtMin(done.slot)}\n` +
      `Nome: ${done.name}`
    return (
      <section className="section section--paper" id="agendar">
        <div className="wrap">
          <div className="done">
            <Ticket
              title="Horário reservado"
              service={done.service}
              professional={done.professional}
              date={done.date}
              slot={done.slot}
            >
              <p className="done__text">Falta só confirmar pelo WhatsApp para garantir o seu horário.</p>
              <a className="btn btn--wa btn--block" href={waLink(whatsapp, text)} target="_blank" rel="noreferrer">
                <Icon name="chat" size={20} />
                Confirmar no WhatsApp
              </a>
              <button className="btn btn--ghost btn--block" type="button" onClick={() => window.location.reload()}>
                Fazer outro agendamento
              </button>
            </Ticket>
          </div>
        </div>
      </section>
    )
  }

  const step2 = !!service
  const step3 = !!professional
  const step4 = slot !== null
  const grouped = PERIODS.map(([label, from, to]) => [label, slots.filter((m) => m >= from && m < to)]).filter(
    ([, list]) => list.length
  )

  return (
    <section className="section section--paper" id="agendar">
      <div className="wrap">
        {header}

        {loading && <p className="notice">Carregando…</p>}
        {!loading && errorText && <p className="notice notice--error">{errorText}</p>}

        {!loading && !errorText && (
          <div className="book">
            <div className="steps">
              <div className="step">
                <h3 className="step__head">
                  <span className="step__num">1</span> Serviço
                </h3>
                <div className="opts">
                  {services.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="opt"
                      aria-pressed={service?.id === s.id}
                      onClick={() => pickService(s)}
                    >
                      <strong>{s.name}</strong>
                      <span>
                        {s.duration_min} min, {money(s.price)}
                      </span>
                    </button>
                  ))}
                  {services.length === 0 && <p className="notice">Nenhum serviço disponível no momento.</p>}
                </div>
              </div>

              <div className={`step${step2 ? '' : ' step--off'}`} inert={step2 ? undefined : ''}>
                <h3 className="step__head">
                  <span className="step__num">2</span> Profissional
                </h3>
                <div className="opts">
                  {availablePros.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="opt"
                      aria-pressed={professional?.id === p.id}
                      onClick={() => {
                        setProfessional(p)
                        setSlot(null)
                      }}
                    >
                      <strong>{p.name}</strong>
                    </button>
                  ))}
                  {step2 && availablePros.length === 0 && (
                    <p className="notice">Nenhum profissional faz esse serviço agora.</p>
                  )}
                </div>
              </div>

              <div className={`step${step3 ? '' : ' step--off'}`} inert={step3 ? undefined : ''}>
                <h3 className="step__head">
                  <span className="step__num">3</span> Dia e horário
                </h3>
                <div className="days" role="group" aria-label="Dia">
                  {days.map((d) => {
                    const off = !workingDays.has(d.weekday)
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        className="day"
                        aria-pressed={date === d.iso}
                        disabled={off}
                        onClick={() => setDate(d.iso)}
                      >
                        <span className="day__dow">{d.today ? 'hoje' : d.dow}</span>
                        <span className="day__num">{d.num}</span>
                        <span className="day__mon">{d.mon}</span>
                      </button>
                    )
                  })}
                </div>
                {date && (
                  <div className="slots">
                    {grouped.map(([label, list]) => (
                      <div key={label} className="slots__group">
                        <p className="slots__label">{label}</p>
                        <div className="slots__grid">
                          {list.map((m) => (
                            <button
                              key={m}
                              type="button"
                              className="slot"
                              aria-pressed={slot === m}
                              onClick={() => setSlot(m)}
                            >
                              {fmtMin(m)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {grouped.length === 0 && <p className="notice">Sem horários livres nesse dia. Tente outro.</p>}
                  </div>
                )}
              </div>

              <form className={`step${step4 ? '' : ' step--off'}`} inert={step4 ? undefined : ''} onSubmit={submit}>
                <h3 className="step__head">
                  <span className="step__num">4</span> Seus dados
                </h3>
                <div className="fields">
                  <label className="field">
                    <span className="field__label">Nome</span>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Como podemos te chamar?"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label className="field">
                    <span className="field__label">WhatsApp</span>
                    <input
                      className="input"
                      value={phone}
                      onChange={(e) => setPhone(maskPhone(e.target.value))}
                      placeholder="(41) 91234-5678"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                    />
                  </label>
                </div>
                {formError && (
                  <p className="notice notice--error" role="alert">
                    {formError}
                  </p>
                )}
                <button className="btn btn--primary" disabled={saving}>
                  {saving ? 'Agendando…' : 'Confirmar agendamento'}
                </button>
              </form>
            </div>

            <Ticket title="Sua comanda" service={service} professional={professional} date={date} slot={slot} />
          </div>
        )}
      </div>
    </section>
  )
}
