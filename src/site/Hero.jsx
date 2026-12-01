import { content } from '../content'
import { useCatalog } from '../lib/catalog'
import { waLink } from '../lib/utils'

// Linhas que lembram o ar do secador e uma mecha de cabelo. São desenhadas uma vez, ao abrir o site.
const FLOW = [
  'M-260 470 C-60 330 120 640 330 500 S 640 330 880 470 S 1010 560 1070 430',
  'M-240 560 C-20 450 150 700 360 570 S 690 410 930 540',
  'M-200 380 C 10 260 180 500 400 400 S 720 260 960 380',
]

export default function Hero() {
  const { whatsapp, shopName } = useCatalog()
  const { hero } = content
  const first = shopName.split(' ')[0]

  return (
    <section className="hero" id="inicio">
      <div className="hero__sun">
        <svg className="hero__flow" viewBox="0 0 800 800" aria-hidden="true">
          {FLOW.map((d, i) => (
            <path key={i} d={d} pathLength="1" style={{ '--i': i }} />
          ))}
        </svg>
        {hero.image ? (
          <img className="hero__photo" src={hero.image} alt="" />
        ) : (
          content.logo && <img className="hero__mark" src={content.logo} alt="" />
        )}
      </div>

      <p className="hero__script" aria-hidden="true">
        {first}
      </p>

      <div className="hero__copy">
        <h1 className="hero__title">{hero.title}</h1>
        <p className="hero__lead">{hero.lead}</p>
        <div className="hero__actions">
          <a className="btn btn--primary" href="#agendar">
            Agendar horário
          </a>
          <a
            className="link-line"
            href={waLink(whatsapp, 'Olá! Gostaria de falar com a Thaynna.')}
            target="_blank"
            rel="noreferrer"
          >
            Falar no WhatsApp
          </a>
        </div>
      </div>

      <a className="hero__badge" href="#agendar" aria-label="Agendar horário">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <path id="badge-circle" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
          </defs>
          <text>
            <textPath href="#badge-circle" textLength="282" lengthAdjust="spacing">agende seu horário ✦ agende ✦</textPath>
          </text>
        </svg>
        <span className="hero__badge-arrow">↓</span>
      </a>
    </section>
  )
}
