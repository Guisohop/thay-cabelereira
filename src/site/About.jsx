import { content } from '../content'

export default function About() {
  const { texts, hours, address, city } = content
  return (
    <section className="section space" id="sobre">
      <div className="wrap space__grid">
        <div className="space__copy">
          <h2 className="space__script">Venha tomar um café</h2>
          {texts.about.map((p, i) => (
            <p key={i} className="space__text">
              {p}
            </p>
          ))}
        </div>
        <div className="space__info">
          <h3 className="space__label">Horário</h3>
          <dl className="space__hours">
            {hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
          <h3 className="space__label">Onde estamos</h3>
          <p className="space__address">
            {address}
            <br />
            {city}
          </p>
        </div>
      </div>
    </section>
  )
}
