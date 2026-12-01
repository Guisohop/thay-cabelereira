import { useLayoutEffect } from 'react'

// =====================================================================
//  EFEITOS AO ROLAR O SITE
//   1. Revelar: textos, cards e fotos aparecem suavemente ao entrar na tela
//   2. Barra de progresso de leitura no fim do cabeçalho
//   3. Sombra no cabeçalho depois que a página começa a rolar
//   4. Parallax: as fotos de fundo (banner e faixa) rolam mais devagar que o conteúdo
//   5. Menu: a seção que está na tela fica destacada no cabeçalho
//
//  Quem pediu "movimento reduzido" no sistema (acessibilidade) só vê os itens 2, 3 e 5.
//  Sem JavaScript, nada fica escondido: o conteúdo aparece normalmente.
// =====================================================================

// [seletor, direção, atraso inicial (ms), atraso entre irmãos (ms)]
// Direções: up (sobe), left / right (entram pelos lados), zoom (cresce)
const REVEAL = [
  ['.step', 'up', 0, 110],
  ['.ticket', 'right', 150, 0],
  ['.svc', 'left', 0, 70],
  ['.gallery > li', 'zoom', 0, 80],
]

const PARALLAX_SPEED = 0.12
const REVEAL_MS = 900

export function useScrollFx() {
  useLayoutEffect(() => {
    const root = document.documentElement
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canObserve = 'IntersectionObserver' in window
    const cleanups = []

    if (motion && canObserve) root.classList.add('fx-on')

    // ---------- 1. revelar ao entrar na tela ----------
    const revealIO =
      motion && canObserve
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue
                const el = entry.target
                revealIO.unobserve(el)
                el.classList.add('fx--in')
                const delay = parseInt(el.style.getPropertyValue('--fx-delay'), 10) || 0
                // depois da animação, remove as classes: o elemento volta ao estado normal
                setTimeout(() => {
                  el.classList.remove('fx', 'fx--in', `fx--${el.dataset.fx}`)
                  el.style.removeProperty('--fx-delay')
                }, delay + REVEAL_MS + 250)
              }
            },
            { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
          )
        : null

    function markReveal() {
      if (!revealIO) return
      for (const [selector, variant, base, step] of REVEAL) {
        const seen = new Map()
        document.querySelectorAll(selector).forEach((el) => {
          if (el.dataset.fx) return
          const i = seen.get(el.parentElement) ?? 0
          seen.set(el.parentElement, i + 1)
          el.dataset.fx = variant
          el.style.setProperty('--fx-delay', `${base + Math.min(i, 5) * step}ms`)
          el.classList.add('fx', `fx--${variant}`)
          revealIO.observe(el)
        })
      }
    }

    // ---------- 5. menu destacando a seção atual ----------
    const links = [...document.querySelectorAll('.drawer__link')]
    const spyIO = canObserve
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue
              for (const a of links) {
                if (a.hash === `#${entry.target.id}`) a.setAttribute('aria-current', 'true')
                else a.removeAttribute('aria-current')
              }
            }
          },
          { rootMargin: '-45% 0px -50% 0px' }
        )
      : null

    // ---------- 4. parallax ----------
    const layers = new Set() // camadas de foto que estão na tela agora
    const parallaxIO =
      motion && canObserve
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) layers.add(entry.target)
                else layers.delete(entry.target)
              }
              update()
            },
            { rootMargin: '10% 0px' }
          )
        : null

    function scan() {
      markReveal()
      document.querySelectorAll('main section[id], footer[id]').forEach((s) => spyIO?.observe(s))
      document.querySelectorAll('[data-parallax]').forEach((l) => parallaxIO?.observe(l))
    }

    // ---------- 2, 3 e 4: rolagem ----------
    const header = document.querySelector('.hdr')
    let ticking = false

    function update() {
      ticking = false
      const y = window.scrollY
      const max = root.scrollHeight - window.innerHeight
      root.style.setProperty('--scroll-p', max > 0 ? Math.min(1, y / max).toFixed(4) : '0')
      header?.classList.toggle('is-scrolled', y > 24)

      const mid = window.innerHeight / 2
      layers.forEach((layer) => {
        const box = layer.parentElement.getBoundingClientRect()
        const limit = box.height * 0.14 - 2 // a camada tem 14% de folga em cima e embaixo
        const shift = (mid - (box.top + box.height / 2)) * PARALLAX_SPEED
        layer.style.setProperty('--py', `${Math.max(-limit, Math.min(limit, shift)).toFixed(1)}px`)
      })
    }
    function onScroll() {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(update)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    })

    // Seções que aparecem depois (serviços e equipe vêm do banco) também ganham os efeitos.
    let queued = false
    const mutations = new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        scan()
      })
    })
    mutations.observe(document.getElementById('root'), { childList: true, subtree: true })

    scan()
    update()

    return () => {
      mutations.disconnect()
      revealIO?.disconnect()
      spyIO?.disconnect()
      parallaxIO?.disconnect()
      cleanups.forEach((fn) => fn())
      root.classList.remove('fx-on')
      root.style.removeProperty('--scroll-p')
      header?.classList.remove('is-scrolled')
    }
  }, [])
}
