import { content } from '../content'
import { useCatalog } from '../lib/catalog'
import { money } from '../lib/utils'

export default function Services() {
  const { loading, errorText, services, chooseService } = useCatalog()

  return (
    <section className="section menu" id="servicos">
      <div className="wrap">
        <header className="menu__head">
          <h2 className="display">Serviços</h2>
          <p className="menu__lead">{content.texts.services}</p>
        </header>

        {loading && <p className="menu__msg">Carregando serviços…</p>}
        {!loading && errorText && <p className="menu__msg">{errorText}</p>}
        {!loading && !errorText && services.length === 0 && (
          <p className="menu__msg">Os serviços serão publicados em breve.</p>
        )}
        {services.length > 0 && (
          <ul className="menu__list">
            {services.map((s) => (
              <li key={s.id} className="svc">
                <button className="svc__btn" type="button" onClick={() => chooseService(s.id)}>
                  <span className="svc__name">{s.name}</span>
                  <span className="svc__time">{s.duration_min} min</span>
                  <span className="svc__price">{money(s.price)}</span>
                  <span className="svc__go">Agendar</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
