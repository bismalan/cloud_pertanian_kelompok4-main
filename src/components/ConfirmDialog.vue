<script setup>
// Delete confirmation. Sits above every other popup (z-60); Esc / backdrop / Batal cancel.
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { useLenis } from 'lenis/vue'
import Icon from './Icon.vue'
import { confirmState as c, settleConfirm } from '../confirm'
import { reduce } from '../motion'

const cancelBtn = ref()
const lenis = useLenis()
let opener, stoppedLenis

// Capture phase + stopImmediatePropagation: Esc closes only this dialog, not a popup underneath it.
const onKey = (e) => {
  if (e.key !== 'Escape') return
  e.stopImmediatePropagation()
  settleConfirm(false)
}

watch(() => c.open, async (open) => {
  if (open) {
    opener = document.activeElement
    // pause page smooth-scroll unless a popup underneath already did
    stoppedLenis = lenis.value && !lenis.value.isStopped
    if (stoppedLenis) lenis.value.stop()
    addEventListener('keydown', onKey, true)
    await nextTick()
    cancelBtn.value?.$el?.focus() // safe default: Enter on an accidental open does not delete
  } else {
    removeEventListener('keydown', onKey, true)
    if (stoppedLenis) lenis.value?.start()
    if (opener?.isConnected) opener.focus()
  }
})
onBeforeUnmount(() => removeEventListener('keydown', onKey, true))

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 28, mass: 0.8 }
const fade = (d) => ({ duration: reduce ? 0 : d, ease: [0.4, 0, 1, 1] })
</script>

<template>
  <AnimatePresence>
    <motion.div
      v-if="c.open"
      key="confirm-backdrop"
      :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="{ duration: reduce ? 0 : 0.18 }"
      class="fixed inset-0 z-[60] grid place-items-center bg-dark/45 p-4 backdrop-blur-[2px]"
      data-lenis-prevent
      @click.self="settleConfirm(false)"
    >
      <motion.div
        role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg"
        :initial="{ opacity: 0, y: 16, scale: 0.94 }"
        :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }"
        :exit="{ opacity: 0, y: 8, scale: 0.97, transition: fade(0.14) }"
        class="w-full max-w-[400px] rounded-[22px] bg-white p-6 text-center shadow-[0_32px_64px_-16px_rgba(13,31,21,.45)]"
      >
        <!-- icon pops in, then gives a small warning wiggle -->
        <motion.span
          :initial="{ scale: 0.5, rotate: 0 }"
          :animate="reduce ? { scale: 1 } : { scale: 1, rotate: [0, -12, 10, -6, 0] }"
          :transition="reduce ? { duration: 0 } : { scale: spring, rotate: { duration: 0.5, delay: 0.15 } }"
          class="mx-auto grid size-14 place-items-center rounded-full bg-danger-soft text-danger ring-8 ring-danger-soft/50"
        ><Icon name="trash" :size="24" /></motion.span>

        <h2 id="confirm-title" class="mt-5 text-lg font-bold">{{ c.title }}</h2>
        <p id="confirm-msg" class="mt-1.5 text-sm leading-[22px] text-muted">{{ c.message }}</p>

        <div class="mt-6 grid grid-cols-2 gap-2.5">
          <motion.button ref="cancelBtn" type="button" :while-press="{ scale: 0.97 }" class="btn-ghost w-full" @click="settleConfirm(false)">Batal</motion.button>
          <motion.button
            type="button" :while-press="{ scale: 0.97 }"
            class="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-white transition hover:brightness-110"
            @click="settleConfirm(true)"
          ><Icon name="trash" :size="16" /> {{ c.confirmText }}</motion.button>
        </div>
      </motion.div>
    </motion.div>
  </AnimatePresence>
</template>
