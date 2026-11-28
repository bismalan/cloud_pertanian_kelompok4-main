<script setup>
// Admin popup: motion enter/exit, views swap in place (no stacking), own Lenis scroll, GSAP height + content entrance.
import { ref, watch, nextTick, onBeforeUnmount, provide } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { gsap } from 'gsap'
import Lenis from 'lenis'
import { useLenis } from 'lenis/vue'
import Icon from './Icon.vue'
import { reduce, countUp } from '../motion'

const props = defineProps({
  open: Boolean,
  view: { type: String, default: 'main' }, // change it to swap content inside the same popup
  dir: { type: Number, default: 1 }, // 1 = forward, -1 = back; sets the slide direction
  label: { type: String, required: true }, // dialog name for screen readers
  width: { type: String, default: '960px' },
})
const emit = defineEmits(['close'])

const scroller = ref()
const closeBtn = ref()
// closeBtn is a motion.button component, so the DOM node is on $el
const focusClose = () => (closeBtn.value?.$el ?? closeBtn.value)?.focus?.()
const pageLenis = useLenis()
let popLenis, ro, opener
// Content (e.g. DiseaseForm) scrolls inside the popup with this; null when reduced motion is on.
provide('popLenis', () => popLenis)

const onKey = (e) => e.key === 'Escape' && emit('close')
const toTop = () => (popLenis ? popLenis.scrollTo(0, { immediate: true }) : scroller.value?.scrollTo({ top: 0 }))

function smoothHeight(box) {
  let last = box.offsetHeight
  let tween
  ro = new ResizeObserver(() => {
    const target = Math.min(box.firstElementChild.offsetHeight, innerHeight - 32)
    const from = tween?.isActive() ? box.offsetHeight : last
    last = target
    if (Math.abs(from - target) < 2) return
    tween?.kill()
    tween = gsap.fromTo(box, { height: from, overflowY: 'hidden' }, {
      height: target, duration: 0.45, ease: 'power3.out',
      onComplete: () => { gsap.set(box, { clearProps: 'height,overflowY' }); popLenis?.resize() },
    })
  })
  ro.observe(box.firstElementChild)
}

function teardown() {
  removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
  popLenis?.destroy()
  popLenis = null
  ro?.disconnect()
  pageLenis.value?.start()
}

watch(() => props.open, async (v) => {
  if (!v) {
    teardown()
    return opener?.focus()
  }
  opener = document.activeElement
  pageLenis.value?.stop()
  document.body.style.overflow = 'hidden'
  addEventListener('keydown', onKey)
  await nextTick()
  focusClose()
  if (reduce || !scroller.value) return
  popLenis = new Lenis({ wrapper: scroller.value, content: scroller.value.firstElementChild, autoRaf: true, lerp: 0.12 })
  smoothHeight(scroller.value)
})
// Focus would otherwise fall to <body> when the button that switched views unmounts.
// Only while open: on close the view key may change too, and that must not pull focus back into the fading popup.
watch(() => props.view, () => props.open && focusClose())
onBeforeUnmount(teardown)

// Runs when a view mounts (after the old one has left, mode="wait").
const vPopIn = {
  mounted(el) {
    toTop()
    el._ctx = gsap.context(() => {
      countUp(gsap, el) // any [data-count] numbers in the view count up from 0
      if (reduce) return
      gsap.from(el.querySelectorAll('section, article'), { y: 14, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.04 })
      gsap.from(el.querySelectorAll('li'), { x: -8, opacity: 0, duration: 0.35, ease: 'power2.out', stagger: 0.02, delay: 0.14 })
    }, el)
  },
  unmounted: (el) => el._ctx?.revert(),
}

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 30, mass: 0.9 }
const quick = (d) => ({ duration: reduce ? 0 : d, ease: [0.4, 0, 1, 1] })
</script>

<template>
  <Teleport to="body">
    <AnimatePresence>
      <motion.div
        v-if="open"
        key="backdrop"
        :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="{ duration: reduce ? 0 : 0.22 }"
        class="fixed inset-0 z-50 grid place-items-center bg-dark/40 p-3 backdrop-blur-sm sm:p-4"
        @click.self="emit('close')"
      >
        <motion.div
          role="dialog" aria-modal="true" :aria-label="label"
          :initial="{ opacity: 0, y: 24, scale: 0.96 }"
          :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }"
          :exit="{ opacity: 0, y: 12, scale: 0.98, transition: quick(0.16) }"
          class="relative w-full overflow-hidden rounded-[22px] bg-bg shadow-[0_32px_64px_-16px_rgba(13,31,21,.35)]"
          :style="{ maxWidth: width }"
          data-lenis-prevent
        >
          <motion.button
            ref="closeBtn" type="button" aria-label="Tutup"
            :while-hover="{ rotate: 90 }" :while-press="{ scale: 0.9 }" :transition="spring"
            class="absolute top-4 right-4 z-20 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-sm"
            @click="emit('close')"
          ><Icon name="close" :size="18" /></motion.button>

          <div ref="scroller" class="max-h-[calc(100dvh-32px)] overflow-y-auto overscroll-contain">
            <div class="p-4 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  :key="view" v-pop-in
                  :initial="{ opacity: 0, x: 24 * dir, filter: 'blur(4px)' }"
                  :animate="{ opacity: 1, x: 0, filter: 'blur(0px)', transition: reduce ? { duration: 0 } : { duration: 0.38, ease: [0.22, 1, 0.36, 1] } }"
                  :exit="{ opacity: 0, x: -12 * dir, filter: 'blur(2px)', transition: quick(0.16) }"
                >
                  <slot />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  </Teleport>
</template>
