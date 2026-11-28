import { animate, inView } from 'motion-v'

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

// Fade + slide up every time the element enters the viewport. Returns a stop function.
export function reveal(el, delay = 0, y = 28) {
  if (reduce) return
  el.style.opacity = '0'
  el.style.transform = `translateY(${y}px)`
  return inView(el, () => {
    const anim = animate(el, { opacity: [0, 1], y: [y, 0] }, { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] })
    // on leave: animate back to hidden so the next entry replays the same animation
    return () => {
      anim.stop()
      animate(el, { opacity: 0, y }, { duration: 0.4, ease: [0.4, 0, 0.6, 1] })
    }
  }, { amount: 0.15, margin: '0px 0px -40px 0px' })
}

// v-reveal="delayMs"
export const vReveal = {
  mounted(el, { value = 0 }) { el._stopReveal = reveal(el, value / 1000) },
  unmounted: (el) => el._stopReveal?.(),
}

// GSAP: count numbers in [data-count] up from 0 (id-ID formatting). Call inside gsap.context for cleanup.
export function countUp(gsap, root) {
  root.querySelectorAll('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count)
    const fmt = (v) => Math.round(v).toLocaleString('id-ID') + (el.dataset.suffix ?? '')
    if (reduce) return (el.textContent = fmt(to))
    const o = { v: 0 }
    gsap.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => (el.textContent = fmt(o.v)) })
  })
}
