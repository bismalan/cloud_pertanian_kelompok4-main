<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { motion, AnimatePresence } from 'motion-v'
import AppLayout from '../components/AppLayout.vue'
import AdminModal from '../components/AdminModal.vue'
import DiseaseDetails from '../components/DiseaseDetails.vue'
import LeafThumb from '../components/LeafThumb.vue'
import Icon from '../components/Icon.vue'
import { diseases, findDisease } from '../data'
import { reduce } from '../motion'

const plant = ref('')
const plants = computed(() => [...new Set(diseases.map((d) => d.plant))])
const list = computed(() => diseases.filter((d) => !plant.value || d.plant === plant.value))

// "Baca selengkapnya" opens the disease in a popup (AdminModal: motion in/out, own Lenis scroll, GSAP entrance).
// Picking a similar disease swaps the content in place; `trail` lets "Kembali" step back through them.
const sel = ref(null)
const trail = ref([])
const dir = ref(1)
const similar = computed(() => (sel.value?.similar || []).map(findDisease).filter(Boolean))
const openDisease = (d) => ((trail.value = []), (dir.value = 1), (sel.value = d))
const closeDisease = () => (sel.value = null)
const goSimilar = (d) => ((trail.value = [...trail.value, sel.value]), (dir.value = 1), (sel.value = d))
const goBack = () => ((dir.value = -1), (sel.value = trail.value.at(-1)), (trail.value = trail.value.slice(0, -1)))

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 28 }
const card = (i) => ({
  initial: { opacity: 0, y: 16, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: reduce ? { duration: 0 } : { ...spring, delay: Math.min(i, 8) * 0.04 } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: reduce ? 0 : 0.15 } },
})

// GSAP: leaf icons on the cards sway gently once the grid is in.
const grid = ref()
let ctx
onMounted(() => {
  if (reduce) return
  ctx = gsap.context(() => {
    gsap.from('.card-leaf', { rotate: -18, scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(2)', stagger: 0.06, delay: 0.25 })
  }, grid.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <AppLayout active="penyakit">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold">Info Penyakit</h1>
        <p class="mt-1 text-[15px] text-muted">Basis pengetahuan penyakit yang dipakai untuk penjelasan dan rekomendasi.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button :class="!plant ? 'chip-active' : 'chip'" class="!h-9" @click="plant = ''">Semua</button>
        <button v-for="p in plants" :key="p" :class="plant === p ? 'chip-active' : 'chip'" class="!h-9" @click="plant = p">{{ p }}</button>
      </div>
    </div>

    <div ref="grid" class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <!-- layout: cards glide into their new spots when the plant filter changes -->
      <AnimatePresence>
        <motion.button
          v-for="(d, i) in list"
          :key="d.slug"
          type="button"
          layout
          v-bind="card(i)"
          :while-hover="reduce ? undefined : { y: -4 }"
          :while-press="{ scale: 0.98 }"
          :aria-label="`Baca selengkapnya: ${d.name}`"
          aria-haspopup="dialog"
          class="card group flex cursor-pointer flex-col overflow-hidden text-left transition-shadow hover:shadow-[0_18px_36px_-18px_rgba(13,31,21,.35)]"
          @click="openDisease(d)"
        >
          <img v-if="d.image" :src="d.image" :alt="`Daun ${d.plant.toLowerCase()} dengan ${d.name}`" class="h-24 w-full object-cover" />
          <div v-else class="grid h-24 w-full place-items-center" :style="{ background: d.band, color: d.leaf }"><Icon name="leaf" :size="54" class="card-leaf" /></div>
          <div class="flex flex-1 flex-col gap-1.5 p-[18px]">
            <p class="text-[11px] font-semibold tracking-[.08em] text-leaf uppercase">{{ d.plant }} · {{ d.type }}</p>
            <h2 class="text-[17px] font-semibold">{{ d.name }}{{ d.slug === 'virus-kuning' ? ` (${d.alias})` : '' }}</h2>
            <p class="text-[13px] leading-5 text-muted">{{ d.short }}</p>
            <p class="mt-auto flex items-center gap-1 pt-6 text-[13px] font-semibold text-leaf">
              Baca selengkapnya
              <span class="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
            </p>
          </div>
        </motion.button>
      </AnimatePresence>
    </div>

    <AdminModal :open="!!sel" :view="sel?.slug || ''" :dir="dir" :label="sel ? `Info penyakit ${sel.name}` : ''" @close="closeDisease">
      <div v-if="sel" class="flex flex-col gap-5">
        <div class="flex flex-wrap items-center gap-3 pr-12">
          <button v-if="trail.length" type="button" class="btn-ghost !h-9 !px-3 text-[13px]" @click="goBack">
            <Icon name="back" :size="14" /> {{ trail.at(-1).name }}
          </button>
          <p class="tag">Info penyakit · {{ sel.plant }}</p>
        </div>

        <DiseaseDetails :d="sel">
          <template #aside>
            <aside class="flex flex-col gap-5">
              <section class="flex flex-col gap-2.5 rounded-[18px] bg-gradient-to-br from-dark to-dark-2 p-[22px]">
                <h2 class="text-lg font-bold text-white">Curiga tanamanmu terkena?</h2>
                <p class="text-[13px] leading-5 text-[#C4D4C8]">Foto daunnya dan biarkan AI memeriksa.</p>
                <RouterLink to="/deteksi" class="btn-lime !h-[42px] w-fit">Deteksi Sekarang</RouterLink>
              </section>
              <section v-if="similar.length" class="card flex flex-col gap-3 p-5">
                <h2 class="text-base font-semibold">Penyakit serupa</h2>
                <motion.button
                  v-for="s in similar" :key="s.slug" type="button"
                  :while-hover="reduce ? undefined : { x: 3 }" :while-press="{ scale: 0.98 }" :transition="spring"
                  class="flex cursor-pointer items-center gap-3 rounded-xl bg-bg p-2.5 text-left"
                  @click="goSimilar(s)"
                >
                  <LeafThumb :color="s.leaf" :bg="s.band" :size="40" />
                  <span class="flex-1">
                    <span class="block text-sm font-semibold">{{ s.name }}</span>
                    <span class="block text-xs text-faint">{{ s.plant }}</span>
                  </span>
                  <Icon name="chevron" :size="16" class="text-faint" />
                </motion.button>
              </section>
            </aside>
          </template>
        </DiseaseDetails>
      </div>
    </AdminModal>
  </AppLayout>
</template>
