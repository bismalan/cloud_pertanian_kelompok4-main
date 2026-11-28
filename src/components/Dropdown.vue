<script setup>
import { ref, watch, useId, onBeforeUnmount } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import Icon from './Icon.vue'
import { reduce } from '../motion'

defineProps({ options: { type: Array, required: true }, label: { type: String, required: true } })
const model = defineModel({ type: String, default: '' })
const open = ref(false)
const id = useId() // keeps each dropdown's sliding highlight separate
const trigger = ref()

const pick = (o) => {
  model.value = o
  open.value = false
}
const onKey = (e) => {
  if (e.key !== 'Escape') return
  open.value = false
  trigger.value?.focus()
}
watch(open, (v) => (v ? addEventListener('keydown', onKey) : removeEventListener('keydown', onKey)))
onBeforeUnmount(() => removeEventListener('keydown', onKey))

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 30, mass: 0.7 }
const fade = (d, delay = 0) => ({ duration: reduce ? 0 : d, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] })
</script>

<template>
  <div class="relative">
    <button
      ref="trigger"
      type="button"
      class="flex h-10 min-w-40 cursor-pointer items-center gap-2 rounded-[10px] border bg-white pr-3 pl-3.5 text-[13px] transition-[border-color,box-shadow] duration-200"
      :class="open ? 'border-lime ring-4 ring-lime/15' : 'border-line hover:border-field'"
      aria-haspopup="listbox"
      :aria-label="label"
      :aria-expanded="open"
      @click="open = !open"
    >
      <!-- the chosen value slides in when it changes -->
      <span class="relative flex-1 overflow-hidden text-left">
        <AnimatePresence mode="popLayout" :initial="false">
          <motion.span
            :key="model"
            :initial="{ opacity: 0, y: 8 }" :animate="{ opacity: 1, y: 0 }" :exit="{ opacity: 0, y: -8 }" :transition="fade(0.22)"
            class="block whitespace-nowrap"
          >{{ model }}</motion.span>
        </AnimatePresence>
      </span>
      <motion.span :animate="{ rotate: open ? 180 : 0 }" :transition="spring" class="grid text-muted"><Icon name="caret" :size="14" /></motion.span>
    </button>

    <div v-if="open" class="fixed inset-0 z-10" @click="open = false" />
    <AnimatePresence>
      <motion.div
        v-if="open"
        key="list"
        role="listbox"
        :aria-label="label"
        :initial="{ opacity: 0, y: -6, scale: 0.96 }"
        :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }"
        :exit="{ opacity: 0, y: -4, scale: 0.98, transition: fade(0.12) }"
        class="absolute right-0 z-20 mt-1.5 w-full origin-top rounded-xl border border-field bg-white p-1.5 shadow-[0_18px_36px_-14px_rgba(13,31,21,.28)]"
      >
        <motion.button
          v-for="(o, i) in options"
          :key="o"
          type="button"
          role="option"
          :aria-selected="model === o"
          :initial="{ opacity: 0, x: -6 }" :animate="{ opacity: 1, x: 0 }" :transition="fade(0.2, 0.02 + i * 0.025)"
          class="group relative flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium whitespace-nowrap"
          @click="pick(o)"
        >
          <span class="absolute inset-0 rounded-lg transition-colors group-hover:bg-bg" />
          <!-- highlight glides between options as the selection moves -->
          <motion.span v-if="model === o" :layout-id="`dd-active-${id}`" :transition="spring" class="absolute inset-0 rounded-lg bg-lime-soft" />
          <span class="relative">{{ o }}</span>
          <motion.span
            v-if="model === o"
            :initial="{ scale: 0.4, opacity: 0 }" :animate="{ scale: 1, opacity: 1 }" :transition="spring"
            class="relative ml-auto grid text-leaf"
          ><Icon name="check" :size="16" /></motion.span>
        </motion.button>
      </motion.div>
    </AnimatePresence>
  </div>
</template>
