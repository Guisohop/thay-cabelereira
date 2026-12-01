import { content } from '../content'

// Só aparece quando houver avaliações reais em content.testimonials.
export default function Testimonials() {
  if (!content.show.testimonials || content.testimonials.length === 0) return null

  return (
    <section className="section quotes" id="avaliacoes">
      <div className="wrap">
        <h2 className="display">O que dizem as clientes</h2>
        <ul className="quotes__list">
          {content.testimonials.map((t) => (
            <li key={t.name}>
              <blockquote className="quote">
                <p>{t.text}</p>
                <footer>{t.name}</footer>
              </blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
