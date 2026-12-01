import { content } from '../content'
import { useCatalog } from '../lib/catalog'
import { money, waLink } from '../lib/utils'
import { Icon } from '../components/Icons'
import ProductArt from '../components/ProductArt'

export default function Products() {
  const { whatsapp } = useCatalog()
  if (!content.show.products || content.products.length === 0) return null

  return (
    <section className="section shelf" id="produtos">
      <div className="wrap">
        <header className="menu__head">
          <h2 className="display">Para levar para casa</h2>
          <p className="menu__lead">{content.texts.products}</p>
        </header>
      </div>
      <ul className="shelf__row" aria-label="Produtos">
        {content.products.map((p) => (
          <li key={p.name} className="item">
            <div className="item__art">
              {p.image ? <img src={p.image} alt={p.name} /> : <ProductArt kind={p.kind} />}
            </div>
            <h3 className="item__name">{p.name}</h3>
            <p className="item__text">{p.description}</p>
            <div className="item__foot">
              <span className="item__price">{money(p.price)}</span>
              <a
                className="link-line"
                href={waLink(whatsapp, `Olá! Quero pedir: ${p.name}.`)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="chat" size={16} />
                Pedir
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
