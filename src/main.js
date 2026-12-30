import './styles.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Flip } from 'gsap/Flip'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin)
// Phone address bars resize the viewport while scrolling; ignoring that stops pinned sections from jumping.
ScrollTrigger.config({ ignoreMobileResize: true })
gsap.defaults({ force3D: true })

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches
const DESKTOP = '(min-width: 52.01rem)'
const mm = gsap.matchMedia()

/* ---------- smooth scroll ---------- */
let lenis
if (!reduced) {
  // Wheel and trackpad are eased; touch keeps the phone's own native scrolling, which is the smoothest there.
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: 0, duration: 1.4 } })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
}

/* ---------- navigation state ---------- */
const here = location.pathname.split('/').pop() || 'index.html'
$$('.nav a, .menu__links a').forEach((a) => {
  const target = a.getAttribute('href').replace('./', 'index.html')
  if (target === here || (here === 'santorini.html' && target === 'destinations.html')) a.setAttribute('aria-current', 'page')
})

/* ---------- header ---------- */
const header = $('.site-header')
ScrollTrigger.create({
  start: 0,
  end: 'max',
  onUpdate(self) {
    header.classList.toggle('is-scrolled', self.scroll() > 40)
    header.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 400 && !document.body.classList.contains('menu-open'))
  },
})

/* ---------- mobile menu ---------- */
const burger = $('.burger')
const menu = $('#menu')
const menuTl = gsap.timeline({
  paused: true,
  defaults: { ease: 'expo.inOut' },
  onReverseComplete() { menu.hidden = true },
})
  .to('.menu__bg', { clipPath: 'circle(150% at calc(100% - 2.6rem) 2.4rem)', duration: reduced ? 0 : 0.9 })
  .from('.menu__links a span', { yPercent: 110, duration: reduced ? 0 : 0.8, stagger: 0.06, ease: 'expo.out' }, reduced ? 0 : 0.35)
  .from('.menu__foot', { autoAlpha: 0, y: 16, duration: reduced ? 0 : 0.5, ease: 'power2.out' }, '<0.3')

function setMenu(open) {
  burger.setAttribute('aria-expanded', open)
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  document.body.classList.toggle('menu-open', open)
  if (open) { menu.hidden = false; lenis?.stop(); menuTl.timeScale(1).play() }
  else { lenis?.start(); menuTl.timeScale(1.6).reverse() }
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'))
addEventListener('keydown', (e) => e.key === 'Escape' && document.body.classList.contains('menu-open') && setMenu(false))
matchMedia(DESKTOP).addEventListener('change', (e) => e.matches && document.body.classList.contains('menu-open') && setMenu(false))

/* ---------- page curtain (enter + leave) ---------- */
const curtain = $('.curtain')
function enter() {
  if (reduced) return initAnimations()
  // Hold the curtain until the first screen's media is ready (2.5s at most), so nothing pops in afterwards.
  const media = $('.hero video, .detail-hero__media img, .page-hero img, .page-hero video')
  const ready = new Promise((res) => {
    if (!media) return res()
    const done = media.tagName === 'VIDEO' ? media.readyState >= 3 : media.complete
    if (done) return res()
    media.addEventListener(media.tagName === 'VIDEO' ? 'canplay' : 'load', res, { once: true })
    media.addEventListener('error', res, { once: true })
    setTimeout(res, 2500)
  })
  const bar = gsap.fromTo('.curtain__bar i', { scaleX: 0 }, { scaleX: 0.85, duration: 2.5, ease: 'power1.out' })
  ready.then(() => {
    bar.kill()
    gsap.timeline()
      .to('.curtain__bar i', { scaleX: 1, duration: 0.3, ease: 'power2.out' })
      .to('.curtain__mark, .curtain__bar', { autoAlpha: 0, y: -16, duration: 0.35, ease: 'power2.in' })
      .to(curtain, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '-=0.1')
      .add(initAnimations, '-=0.72')
      .set(curtain, { visibility: 'hidden' })
  })
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]')
  if (!a || reduced || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return
  const href = a.getAttribute('href')
  if (/^(#|mailto:|tel:|https?:)/.test(href)) return
  e.preventDefault()
  gsap.timeline({ onComplete: () => { location.href = a.href } })
    .set(curtain, { yPercent: 100, visibility: 'visible' })
    .set('.curtain__mark', { autoAlpha: 1, y: 0 })
    .set('.curtain__bar', { autoAlpha: 0 })
    .to(curtain, { yPercent: 0, duration: 0.7, ease: 'expo.inOut' })
})
addEventListener('pageshow', (e) => e.persisted && gsap.set(curtain, { yPercent: -100, visibility: 'hidden' }))
$('[data-top]')?.addEventListener('click', (e) => {
  e.preventDefault()
  lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0)
})

/* ---------- shared scroll animations ---------- */
let started = false
function initAnimations() {
  if (started) return
  started = true
  if (reduced) return pageLogic()

  // Text: lines, words or characters rise out of a mask when they enter the viewport.
  $$('[data-split]').forEach((el) => {
    const type = el.dataset.split || 'lines'
    const delay = parseFloat(el.dataset.delay || 0)
    gsap.set(el, { visibility: 'visible' })
    SplitText.create(el, {
      type: type === 'chars' ? 'words,chars' : type,
      mask: type === 'chars' ? 'chars' : type,
      autoSplit: true,
      aria: 'auto',
      onSplit(self) {
        return gsap.from(self[type], {
          yPercent: 110,
          duration: type === 'chars' ? 0.9 : 1.1,
          ease: 'expo.out',
          stagger: type === 'chars' ? 0.035 : type === 'words' ? 0.04 : 0.09,
          delay,
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        })
      },
    })
  })

  // Blocks fade up; siblings that enter together are staggered.
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09 }),
  })

  // Images open like a shutter while the picture inside settles back, then drift at their own pace.
  $$('[data-clip]').forEach((el) => {
    const delay = parseFloat(el.dataset.delay || 0)
    const st = { trigger: el, start: 'top 94%', once: true }
    gsap.fromTo(el, { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0% round 1.4rem)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 1.4rem)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath', delay, scrollTrigger: st,
    })
    const inner = $('img, video', el)
    if (inner) gsap.from(inner, { scale: 1.28, duration: 1.9, ease: 'expo.out', delay, scrollTrigger: st })
  })
  $$('.frame > img, .frame > video').forEach((img) => {
    if (img.closest('.days__sticky, .rail')) return
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
  })
  $$('.cta__media').forEach((m) => gsap.fromTo(m, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: m.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }))

  // Films only decode while they are on screen.
  $$('video').forEach((v) => ScrollTrigger.create({
    trigger: v, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => { if (self.isActive) { if (!v.dataset.userPaused) v.play().catch(() => {}) } else v.pause() },
  }))

  // Numbers count up.
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count)
    const o = { v: 0 }
    gsap.to(o, { v: end, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en') + (el.dataset.suffix || '') } })
  })

  // Footer wordmark rises as the page ends.
  gsap.from('.footer__word span', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.footer__word', start: 'top bottom', end: 'bottom bottom', scrub: true } })

  pageLogic()
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
  addEventListener('load', () => ScrollTrigger.refresh())
}

/* ---------- pointer extras ---------- */
if (finePointer && !reduced) {
  $$('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' })
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' })
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      x((e.clientX - r.left - r.width / 2) * 0.35); y((e.clientY - r.top - r.height / 2) * 0.35)
    })
    el.addEventListener('pointerleave', () => { x(0); y(0) })
  })

  const cursor = $('.cursor')
  const label = $('.cursor__label')
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' })
  const cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' })
  addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY) })
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-cursor]')
    if (t) label.textContent = t.dataset.cursor
    gsap.to(cursor, { scale: t ? 1 : 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
  })
}

/* ---------- newsletter ---------- */
$$('[data-newsletter]').forEach((form) => form.addEventListener('submit', (e) => {
  e.preventDefault()
  $('.field-inline', form).hidden = true
  const ok = $('.footer__ok', form)
  ok.hidden = false
  gsap.from(ok, { autoAlpha: 0, y: 10, duration: 0.5 })
}))

/* ---------- page-specific ---------- */
function pageLogic() {
  home(); destinations(); detail(); about(); planner()
  if (reduced) return
  marquee(); quotes()
}

function home() {
  const hero = $('.hero')
  if (!hero) return

  const video = $('video', hero)
  const toggle = $('.hero__sound')
  toggle?.addEventListener('click', () => {
    const paused = video.paused
    paused ? video.play() : video.pause()
    if (paused) delete video.dataset.userPaused; else video.dataset.userPaused = '1'
    toggle.classList.toggle('is-paused', !paused)
    toggle.setAttribute('aria-label', paused ? 'Pause film' : 'Play film')
    $('b', toggle).textContent = paused ? 'Pause film' : 'Play film'
  })
  if (reduced) { video.pause(); toggle?.classList.add('is-paused'); if (toggle) $('b', toggle).textContent = 'Play film'; return }

  // Load: the film settles while the wall rolls in.
  gsap.from('.hero__media', { scale: 1.18, duration: 2.4, ease: 'expo.out' })
  gsap.from('.hero__wall', { yPercent: 100, duration: 1.6, ease: 'expo.out', delay: 0.2 })
  gsap.from('.hero__card', { yPercent: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', delay: 0.9 })
  gsap.from('.hero__scroll', { scale: 0, duration: 1.1, ease: 'back.out(1.6)', delay: 1.1 })
  gsap.to('.hero__ring', { rotation: 360, duration: 20, repeat: -1, ease: 'none', transformOrigin: '50% 50%' })

  // Scroll: film sinks, copy lifts away, wall grows.
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__media video', { yPercent: 14, ease: 'none' }, 0)
    .to(".hero__content", { yPercent: -30, autoAlpha: 0, ease: 'none' }, 0)
    .to('.hero__card', { yPercent: -60, ease: 'none' }, 0)
    .to('.hero__scroll', { autoAlpha: 0, yPercent: -40, ease: 'none', duration: 0.35 }, 0)
    .to('.hero__wall', { scaleY: 1.9, transformOrigin: 'bottom', ease: 'none' }, 0)

  // Pointer parallax on the film.
  if (finePointer) {
    const px = gsap.quickTo('.hero__media', 'x', { duration: 1.2, ease: 'power3' })
    const py = gsap.quickTo('.hero__media', 'y', { duration: 1.2, ease: 'power3' })
    hero.addEventListener('pointermove', (e) => { px((e.clientX / innerWidth - 0.5) * -24); py((e.clientY / innerHeight - 0.5) * -14) })
  }

  // The place name grows into place as it scrolls through (transform only, so no reflow).
  gsap.fromTo('.place-title h2', { scale: 0.82 }, {
    scale: 1, ease: 'none', transformOrigin: '50% 100%',
    scrollTrigger: { trigger: '.place-title', start: 'top bottom', end: 'top 35%', scrub: true },
  })

  // Destinations slide sideways while the section is pinned (desktop). Phones swipe natively.
  mm.add(DESKTOP, () => {
    const track = $('.rail__track')
    const dist = () => track.scrollWidth - innerWidth
    const setBar = gsap.quickSetter('.rail__progress i', 'scaleX')
    const slide = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.rail-section', start: 'center center', end: () => '+=' + dist(), pin: true, scrub: 0.9, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (s) => setBar(s.progress),
      },
    })
    // Each picture drifts inside its card as the strip moves.
    $$('.dest img', track).forEach((img) => {
      gsap.fromTo(img, { xPercent: -7 }, { xPercent: 7, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } })
    })
  })

  // Experience rows: an image follows the pointer.
  const preview = $('.xp-preview')
  if (preview && finePointer) {
    const imgs = $$('img', preview)
    const qx = gsap.quickTo(preview, 'x', { duration: 0.5, ease: 'power3' })
    const qy = gsap.quickTo(preview, 'y', { duration: 0.5, ease: 'power3' })
    const list = $('.xp')
    list.addEventListener('pointermove', (e) => { qx(e.clientX); qy(e.clientY) })
    $$('.xp__row', list).forEach((row, i) => row.addEventListener('pointerenter', () => {
      imgs.forEach((im, j) => im.classList.toggle('is-on', i === j))
      gsap.to(preview, { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' })
    }))
    list.addEventListener('pointerleave', () => gsap.to(preview, { opacity: 0, scale: 0.6, duration: 0.35, ease: 'power3.in', overwrite: 'auto' }))
  }

  // Film: a small card grows to fill the screen (scale only, which stays on the GPU).
  const small = matchMedia(DESKTOP).matches ? 0.5 : 0.8
  gsap.timeline({ scrollTrigger: { trigger: '.film', start: 'top top', end: '+=110%', pin: true, scrub: 0.7, anticipatePin: 1 } })
    .fromTo('.film__media', { scale: small, borderRadius: '2rem' }, { scale: 1, borderRadius: '0rem', ease: 'power2.inOut', duration: 1 })
    .fromTo('.film__media video', { scale: 1.3 }, { scale: 1, ease: 'none', duration: 1 }, 0)
    .from('.film__copy > *', { autoAlpha: 0, y: 50, stagger: 0.12, duration: 0.5 }, 0.45)
}

function marquee() {
  $$('.marquee__track').forEach((track) => {
    track.innerHTML += track.innerHTML
    const tween = gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 })
    // One eased value drives the speed, so scrolling nudges the strip without restarting anything.
    const speed = { v: 1 }
    let dir = 1
    const apply = () => tween.timeScale(speed.v)
    ScrollTrigger.create({
      trigger: track, start: 'top bottom', end: 'bottom top',
      onUpdate(self) {
        dir = self.direction
        gsap.to(speed, { v: dir * (1 + Math.min(Math.abs(self.getVelocity()) / 350, 5)), duration: 0.25, overwrite: true, onUpdate: apply })
      },
    })
    ScrollTrigger.addEventListener('scrollEnd', () => gsap.to(speed, { v: dir, duration: 1.4, ease: 'power2.out', overwrite: true, onUpdate: apply }))
  })
}

function quotes() {
  const wrap = $('.quotes')
  if (!wrap) return
  const track = $('.quotes__track', wrap)
  const bounds = () => ({ minX: Math.min(0, wrap.offsetWidth - track.scrollWidth), maxX: 0 })
  const [drag] = Draggable.create(track, { type: 'x', bounds: bounds(), inertia: true, edgeResistance: 0.8, throwResistance: 2200, zIndexBoost: false })
  addEventListener('resize', () => drag.applyBounds(bounds()))
  gsap.from($$('.quote', track), { x: 140, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: wrap, start: 'top 85%', once: true } })
}

function destinations() {
  const grid = $('.dest-grid')
  if (!grid) return
  const items = $$('.dest', grid)
  const chips = $$('.filters .chip')
  const empty = $('.empty')
  function apply(region, animate = true) {
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.filter === region))
    const state = animate && !reduced ? Flip.getState(items) : null
    let shown = 0
    items.forEach((it) => { const on = region === 'all' || it.dataset.region === region; it.hidden = !on; shown += on })
    empty.hidden = shown > 0
    if (state) {
      // Cards that stay glide to their new slot; cards that join fade in.
      Flip.from(state, {
        duration: 0.8, ease: 'expo.inOut', stagger: 0.03,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity,visibility' }),
        onComplete: () => ScrollTrigger.refresh(),
      })
    }
  }
  chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.filter)))
  const wanted = new URLSearchParams(location.search).get('region')
  if (wanted && chips.some((c) => c.dataset.filter === wanted)) apply(wanted, false)
}

function detail() {
  const heroMedia = $('.detail-hero__media')
  if (heroMedia && !reduced) {
    gsap.from(heroMedia, { scale: 1.2, duration: 2.4, ease: 'expo.out' })
    gsap.to(heroMedia, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.detail-hero', start: 'top top', end: 'bottom top', scrub: true } })
  }
  const imgs = $$('.days__sticky .frame img')
  if (!imgs.length) return
  $$('.day').forEach((day, i) => ScrollTrigger.create({
    trigger: day, start: 'top 55%', end: 'bottom 55%',
    onToggle: (s) => s.isActive && imgs.forEach((im, j) => im.classList.toggle('is-on', i === j)),
  }))
}

function about() {
  const m = $('.manifesto')
  if (!m || reduced) return
  const split = SplitText.create(m, { type: 'words', wordsClass: 'word', aria: 'auto' })
  gsap.to(split.words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: m, start: 'top 80%', end: 'bottom 45%', scrub: true } })
}

function planner() {
  const form = $('.planner form')
  if (!form) return
  const steps = $$('.pstep', form)
  const bar = $('.planner__bar i')
  const count = $('.planner__bar b')
  const back = $('.planner__back')
  const next = $('.planner__next span')
  let i = 0

  const pre = new URLSearchParams(location.search).get('to')
  if (pre) $$('input[name=where]', form).forEach((inp) => { if (inp.value.toLowerCase() === pre.toLowerCase()) inp.checked = true })

  $$('.stepper', form).forEach((s) => {
    const out = $('output', s); const input = $('input', s)
    const min = +s.dataset.min; const max = +s.dataset.max
    $$('button', s).forEach((b) => b.addEventListener('click', () => {
      const v = Math.min(max, Math.max(min, +input.value + +b.dataset.step))
      input.value = v; out.textContent = v
      if (!reduced) gsap.fromTo(out, { y: +b.dataset.step * 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 })
    }))
  })
  const range = $('.range input', form)
  const money = (v) => '€' + (+v).toLocaleString('en') + (+v >= +range.max ? '+' : '')
  const paint = () => {
    $('.range output', form).textContent = money(range.value)
    range.style.setProperty('--fill', ((range.value - range.min) / (range.max - range.min)) * 100 + '%')
  }
  range.addEventListener('input', paint); paint()

  function valid() {
    if (i === 0 && !$$('input[name=where]:checked', form).length) { flash(steps[0], 'Pick at least one place, or choose “Surprise me”.'); return false }
    if (i === 3) {
      let ok = true
      $$('.field input[required]', steps[3]).forEach((inp) => {
        const good = inp.checkValidity()
        const field = inp.closest('.field')
        field.classList.toggle('has-error', !good)
        $('small', field).textContent = good ? '' : inp.type === 'email' ? 'Enter an email address like name@example.com.' : 'Enter your name so we know who to write to.'
        if (!good && ok) inp.focus()
        ok = ok && good
      })
      return ok
    }
    return true
  }
  function flash(step, msg) {
    const note = $('.pstep__error', step)
    note.textContent = msg
    if (!reduced) gsap.fromTo(note, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' })
  }
  function go(n) {
    const dir = n > i ? 1 : -1
    steps[i].classList.remove('is-on'); i = n; steps[i].classList.add('is-on')
    back.hidden = i === 0
    next.textContent = i === steps.length - 1 ? 'Send my request' : 'Continue'
    count.textContent = `Step ${i + 1} of ${steps.length}`
    gsap.to(bar, { scaleX: (i + 1) / steps.length, duration: reduced ? 0 : 0.6, ease: 'expo.out' })
    if (!reduced) gsap.fromTo(steps[i].children, { autoAlpha: 0, x: 40 * dir }, { autoAlpha: 1, x: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out' })
    $('legend', steps[i]).focus?.()
  }
  back.addEventListener('click', () => go(i - 1))
  form.addEventListener('change', () => $$('.pstep__error', form).forEach((n) => { n.textContent = '' }))
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (!valid()) return
    if (i < steps.length - 1) return go(i + 1)
    const d = new FormData(form)
    const rows = [
      ['Where', d.getAll('where').join(', ')],
      ['When', `${d.get('month')}, ${d.get('nights')} nights`],
      ['Travellers', d.get('people')],
      ['Budget per person', money(d.get('budget'))],
      ['Pace', d.get('pace')],
    ]
    const done = $('.planner__done')
    $('.summary', done).innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd></dd></div>`).join('')
    $$('.summary dd', done).forEach((dd, k) => { dd.textContent = rows[k][1] })
    $('[data-name]', done).textContent = d.get('name').trim().split(' ')[0]
    $('[data-email]', done).textContent = d.get('email')
    form.hidden = true; $('.planner__bar').hidden = true; done.hidden = false
    if (!reduced) gsap.from(done.children, { autoAlpha: 0, y: 30, duration: 0.8, stagger: 0.08, ease: 'expo.out' })
    done.scrollIntoView({ block: 'center', behavior: 'auto' })
  })
}

enter()
