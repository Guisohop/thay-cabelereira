import { content } from '../content'
import { useCatalog } from '../lib/catalog'
import Placeholder from '../components/Placeholder'

// A equipe vem do cadastro de profissionais do painel admin.
export default function Team() {
  const { loading, professionals } = useCatalog()
  if (!content.show.team || loading || professionals.length === 0) return null
  const solo = professionals.length === 1
  const [lead, ...rest] = content.texts.teamBio

  return (
    <section className="section me" id="equipe">
      <div className={`wrap me__grid${solo ? '' : ' me__grid--many'}`}>
        {professionals.map((p) => {
          const photo = content.team.photos[p.name]
          return (
            <article key={p.id} className="me__item">
              <div className="me__photo">
                {photo ? <img src={photo} alt={p.name} loading="lazy" decoding="async" /> : <Placeholder />}
                <span className="me__chip">{content.team.role}</span>
              </div>
              <div className="me__body">
                <h2 className="display me__name">{solo ? `Conheça a ${p.name.split(' ')[0]}` : p.name}</h2>
                {solo ? (
                  <>
                    <p className="me__quote">{lead}</p>
                    {rest.map((t, i) => (
                      <p key={i} className="me__text">
                        {t}
                      </p>
                    ))}
                  </>
                ) : (
                  <p className="me__text">{content.texts.team}</p>
                )}
                <a className="btn btn--primary" href="#agendar">
                  Agendar com {p.name.split(' ')[0]}
                </a>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
