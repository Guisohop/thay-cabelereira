import { useEffect } from 'react'
import { CatalogProvider, useCatalog } from '../lib/catalog'
import { useScrollFx } from '../lib/scrollFx'
import Header from './Header'
import Hero from './Hero'
import Services from './Services'
import Booking from './Booking'
import Team from './Team'
import Products from './Products'
import Manifesto from './Manifesto'
import About from './About'
import Gallery from './Gallery'
import Testimonials from './Testimonials'
import Contact from './Contact'
import WhatsAppFab from './WhatsAppFab'
import './site.css'

function Page() {
  const { shopName } = useCatalog()
  useScrollFx()
  useEffect(() => {
    document.title = `${shopName} | Agende seu horário`
  }, [shopName])

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Manifesto />
        <Services />
        <Booking />
        <Team />
        <Products />
        <About />
        <Gallery />
        <Testimonials />
      </main>
      <Contact />
      <WhatsAppFab />
    </>
  )
}

export default function Site() {
  return (
    <CatalogProvider>
      <Page />
    </CatalogProvider>
  )
}
