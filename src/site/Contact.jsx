import { content } from '../content'
import { useCatalog } from '../lib/catalog'
import { onlyDigits, waLink } from '../lib/utils'
import { Icon } from '../components/Icons'

export default function Contact() {
  const { whatsapp, shopName } = useCatalog()
  const { phone, email, address, city, instagram, hours, texts, credit } = content
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${city}`)}`

  return (
    <footer className="foot" id="contato">
      <div className="foot__top">
        <p className="foot__mark">{shopName}</p>
        <p className="foot__text">{texts.footer}</p>
        <a className="btn btn--primary" href="#agendar">
          Agendar horário
        </a>
      </div>
      <div className="wrap foot__grid">
        <div>
          <h3 className="foot__title">Contato</h3>
          <ul className="foot__list">
            <li>
              <Icon name="phone" size={18} />
              <a href={`tel:+55${onlyDigits(phone)}`}>{phone}</a>
            </li>
            <li>
              <Icon name="chat" size={18} />
              <a href={waLink(whatsapp)} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </li>
            <li>
              <Icon name="mail" size={18} />
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <Icon name="instagram" size={18} />
              <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer">
                @{instagram}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="foot__title">Horário</h3>
          <dl className="foot__hours">
            {hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h3 className="foot__title">Endereço</h3>
          <ul className="foot__list">
            <li>
              <Icon name="pin" size={18} />
              <a href={maps} target="_blank" rel="noreferrer">
                {address}
                <br />
                {city}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="foot__legal">
        <div className="wrap">
          © {new Date().getFullYear()} {shopName}. Todos os direitos reservados. {credit}{content.demo ? ' | Site demo' : ''}
          <a className="foot__staff" href="/entrar">
            Área da equipe
          </a>
        </div>
      </div>
    </footer>
  )
}
