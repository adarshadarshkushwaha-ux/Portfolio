(() => {
  const d = document, root = d.documentElement
  const $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)]
  const mem = { get: (k) => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch { /* private mode */ } } }
  root.classList.add('js')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  // smooth scroll (self-hosted Lenis), off for people who asked for less motion
  const lenis = !reduce && window.Lenis ? new window.Lenis({ lerp: 0.09 }) : null
  if (lenis) { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf) }; requestAnimationFrame(raf) }
  const lock = (on) => { if (on) lenis?.stop(); else lenis?.start(); d.body.classList.toggle('locked', on) }

  // the profile picker only changes the order of sections
  const ORDER = {
    recruiter: ['story', 'experience', 'about', 'projects', 'skills', 'journey'],
    developer: ['projects', 'skills', 'experience', 'journey', 'about', 'story'],
    creative: ['journey', 'about', 'projects', 'experience', 'story', 'skills'],
  }
  const apply = (p) => { (ORDER[p] || ORDER.recruiter).forEach((id, i) => { const el = d.getElementById(id); if (el) el.style.order = i + 1 }) }
  const intro = $('#intro'), picker = $('#picker')
  const enter = (p) => { root.classList.add('go'); mem.set('profile', p); apply(p); intro.hidden = picker.hidden = true; lock(false); window.scrollTo(0, 0) }
  const seen = mem.get('profile')
  if (seen) { apply(seen); root.classList.add('go') } else { intro.hidden = false; lock(true) }
  $('[data-play]').addEventListener('click', () => { intro.hidden = true; picker.hidden = false; $('[data-profile]').focus() })
  $('[data-skip]').addEventListener('click', () => enter('recruiter'))
  $$('[data-profile]').forEach((b) => b.addEventListener('click', () => enter(b.dataset.profile)))

  // anchors scroll smoothly, with room for the fixed nav
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = d.getElementById(a.getAttribute('href').slice(1)); if (!t) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(t, { offset: -64 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  }))

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.15 })
  $$('.rv').forEach((el) => io.observe(el))

  // journey seasons
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
    $$('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)))
    $$('.season').forEach((s) => { s.hidden = s.id !== b.dataset.s })
  }))
  // big headline letters rise one by one
  $$('[data-split]').forEach((el) => {
    let i = 0
    const nodes = [...el.childNodes]
    el.setAttribute('aria-label', nodes.map((n) => n.textContent).join(' ').trim())
    el.textContent = ''
    nodes.forEach((n) => {
      if (n.nodeName === 'BR') { el.append(d.createElement('br')); return }
      for (const c of n.textContent) { const s = d.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = c === ' ' ? '\u00a0' : c; s.style.setProperty('--i', i++); el.append(s) }
    })
  })
  // stagger siblings, chips and cards
  $$('.rv').forEach((el) => { el.style.setProperty('--d', [...el.parentElement.children].filter((c) => c.classList.contains('rv')).indexOf(el) * 0.09 + 's') })
  $$('.chips').forEach((c) => [...c.children].forEach((s, i) => s.style.setProperty('--k', i)))
  // scroll progress
  const bar = $('#bar')
  const prog = () => { const h = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})` }
  addEventListener('scroll', prog, { passive: true }); prog()
  // copy email
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const t = b.textContent
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied!' } catch { b.textContent = 'Copy failed, select the email above' }
    setTimeout(() => { b.textContent = t }, 2000)
  }))
  // a missing photo should leave no broken-image icon
  $$('img.me').forEach((i) => { const gone = () => { i.hidden = true }; if (i.complete && !i.naturalWidth) gone(); else i.addEventListener('error', gone) })
  // custom cursor: a dot that sticks to the pointer and a ring that glides after it
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const ring = d.createElement('div'), dot = d.createElement('div')
    ring.className = 'cur'; dot.className = 'cur-dot'
    d.body.append(ring, dot); root.classList.add('has-cursor')
    let x = 0, y = 0, rx = 0, ry = 0, shown = false
    addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; dot.style.transform = `translate3d(${x}px,${y}px,0)`
      if (!shown) { shown = true; rx = x; ry = y; ring.classList.add('on'); dot.classList.add('on') }
    }, { passive: true })
    const loop = () => { rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop) }
    requestAnimationFrame(loop)
    d.addEventListener('pointerover', (e) => ring.classList.toggle('hot', !!e.target.closest('a, button, [role=tab], .card, .lk, .xc')))
    d.addEventListener('pointerdown', () => ring.classList.add('down'))
    d.addEventListener('pointerup', () => ring.classList.remove('down'))
    root.addEventListener('pointerleave', () => { shown = false; ring.classList.remove('on'); dot.classList.remove('on') })
  }
  // 3D: cards tilt toward the pointer, the photo and the name shift against each other
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.card, .lk, .xc').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
        el.style.transition = 'transform .12s ease-out'
        el.style.transform = `perspective(900px) rotateY(${px * 16}deg) rotateX(${-py * 16}deg) translateY(-10px) scale(1.02)`
        el.style.setProperty('--gx', `${(px + 0.5) * 100}%`); el.style.setProperty('--gy', `${(py + 0.5) * 100}%`)
      })
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1)'; el.style.transform = '' })
    })
    const photos = $$('.me'), name = $('.hero .mega')
    addEventListener('pointermove', (e) => {
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5
      photos.forEach((m) => { m.style.transform = `perspective(1000px) rotateY(${px * 12}deg) rotateX(${-py * 7}deg) translate3d(${px * -20}px,${py * -14}px,0)` })
      if (name) name.style.transform = `translate3d(${px * 16}px,${py * 10}px,0)`
    }, { passive: true })
  }
  $('#yr').textContent = new Date().getFullYear()
})()
