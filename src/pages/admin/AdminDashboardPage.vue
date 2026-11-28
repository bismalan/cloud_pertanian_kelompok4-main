<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { motion, AnimatePresence } from 'motion-v'
import Lenis from 'lenis'
import { useLenis } from 'lenis/vue'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppLayout from '../../components/AppLayout.vue'
import LeafThumb from '../../components/LeafThumb.vue'
import LeafArt from '../../components/LeafArt.vue'
import ResultDetails from '../../components/ResultDetails.vue'
import DiseaseDetails from '../../components/DiseaseDetails.vue'
import Icon from '../../components/Icon.vue'
import { adminStats, weeklyDetections, detections, adminUsers, findDisease } from '../../data'
import { countUp, reduce } from '../../motion'

gsap.registerPlugin(ScrollTrigger)

const max = Math.max(...weeklyDetections.map(([, t]) => t))
const weekTotal = weeklyDetections.reduce((a, [, t]) => a + t, 0)
const recent = detections.slice(0, 5).map((d, i) => ({ ...d, by: adminUsers[i % adminUsers.length].name }))
const top = [['Early Blight', 812], ['Late Blight', 640], ['Karat Daun', 498], ['Blas Daun', 421], ['Virus Kuning', 306]]

// Detail popup for a row of the recent-detections table.
const sel = ref(null)
const closeBtn = ref()
// closeBtn is a motion.button component, so the DOM node is on $el
const focusClose = () => (closeBtn.value?.$el ?? closeBtn.value)?.focus?.()
// same feel as the close button in AdminModal
const closeSpring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 30, mass: 0.9 }
let opener
const lenis = useLenis()
const full = ref(false) // false = ringkasan, true = hasil lengkap
const open = (d, e) => ((opener = e.currentTarget), (full.value = false), (dir.value = 1), (swapped.value = false), (sel.value = d))
// Navigation direction (1 = deeper: ringkasan → lengkap → info, -1 = back) so views slide the right way.
const dir = ref(1)
const wide = computed(() => !!(full.value || info.value))
// Popup has its own Lenis (smooth wheel scroll inside the dialog); the page's Lenis is stopped meanwhile.
const scroller = ref()
let popLenis
const toTop = () => (popLenis ? popLenis.scrollTo(0, { immediate: true }) : scroller.value?.scrollTo({ top: 0 }))
const toggleFull = () => {
  swapped.value = true
  dir.value = full.value ? -1 : 1
  full.value = !full.value
}
const close = () => (sel.value = null)
const disease = (d) => !d.healthy && findDisease(d.slug)

// "Baca selengkapnya" swaps the dialog content to the disease info (no stacked popup).
const info = ref(null)
const setInfo = (dis) => {
  swapped.value = true
  dir.value = dis ? 1 : -1
  info.value = dis
  focusClose() // the clicked button unmounts, keep focus inside the dialog
}
const openInfo = (dis) => setInfo(dis)
const closeInfo = () => setInfo(null)
const onKey = (e) => e.key === 'Escape' && close()
watch(sel, async (v) => {
  info.value = null
  // pause smooth scroll behind the dialog; return focus to the row button on close
  v ? lenis.value?.stop() : lenis.value?.start()
  document.body.style.overflow = v ? 'hidden' : ''
  if (!v) {
    removeEventListener('keydown', onKey)
    popLenis?.destroy()
    popLenis = null
    ro?.disconnect()
    return opener?.focus()
  }
  addEventListener('keydown', onKey)
  await nextTick()
  focusClose()
  if (reduce || popLenis || !scroller.value) return
  popLenis = new Lenis({ wrapper: scroller.value, content: scroller.value.firstElementChild, autoRaf: true, lerp: 0.12 })
  smoothHeight(scroller.value)
})

// GSAP: when the content height changes (view swap, width change), tween the popup height instead of snapping.
let ro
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
onBeforeUnmount(() => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; popLenis?.destroy(); ro?.disconnect(); lenis.value?.start() })

// v-pop-in: GSAP entrance for each popup view (cards rise, list items slide, numbers count up).
const vPopIn = {
  mounted(el) {
    toTop() // old view is gone by now (mode="wait"), so jumping to the top is invisible
    el._ctx = gsap.context(() => {
      countUp(gsap, el)
      if (reduce) return
      gsap.from(el.querySelectorAll('section, article'), { y: 14, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.04 })
      gsap.from(el.querySelectorAll('li'), { x: -8, opacity: 0, duration: 0.35, ease: 'power2.out', stagger: 0.02, delay: 0.14 })
    }, el)
  },
  unmounted: (el) => el._ctx?.revert(),
}
const t = (d = 0) => ({ duration: reduce ? 0 : 0.28, delay: reduce ? 0 : d, ease: [0.2, 0.7, 0.2, 1] })
const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }
// View swap: enter slides in from the travel direction; exit is a quick fade so the next view isn't kept waiting.
// Dialog lands on a soft spring (same as AdminModal); opacity resolves faster so it never looks ghosted.
const openSpring = reduce
  ? { duration: 0 }
  : { type: 'spring', stiffness: 300, damping: 30, mass: 0.9, opacity: { duration: 0.2, ease: 'easeOut' }, maxWidth: spring }
// The first view rides the dialog's own entrance; sliding/blurring it too made the open feel busy.
const swapped = ref(false)
const view = computed(() => ({
  initial: swapped.value ? { opacity: 0, x: 24 * dir.value, filter: 'blur(4px)' } : false,
  animate: { opacity: 1, x: 0, filter: 'blur(0px)', transition: reduce ? { duration: 0 } : { duration: 0.38, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, x: -12 * dir.value, filter: 'blur(2px)', transition: { duration: reduce ? 0 : 0.16, ease: [0.4, 0, 1, 1] } },
}))

const root = ref()
let ctx
onMounted(() => {
  ctx = gsap.context(() => {
    countUp(gsap, root.value)
    if (reduce) return
    // Bars grow from the baseline when the chart scrolls into view (Lenis drives window scroll, so ScrollTrigger sees it).
    gsap.from('.bar', {
      scaleY: 0, transformOrigin: 'bottom', duration: 0.9, ease: 'power3.out', stagger: 0.06,
      scrollTrigger: { trigger: '.chart', start: 'top 85%' },
    })
    gsap.from('.meter', {
      scaleX: 0, transformOrigin: 'left', duration: 1, ease: 'power2.out', stagger: 0.08,
      scrollTrigger: { trigger: '.meters', start: 'top 90%' },
    })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <AppLayout admin active="admin">
    <div>
      <p class="tag">Panel admin</p>
      <h1 class="mt-1 text-3xl font-bold">Ringkasan sistem</h1>
      <p class="mt-1 text-[15px] text-muted">Aktivitas deteksi seluruh pengguna PlantCare.</p>
    </div>

    <div ref="root" class="flex flex-col gap-6">
      <div class="grid grid-cols-2 gap-5 xl:grid-cols-4">
        <div v-for="s in adminStats" :key="s.label" class="card flex flex-col gap-1.5 p-5">
          <p class="text-sm text-muted">{{ s.label }}</p>
          <p class="text-[32px] leading-tight font-bold tabular-nums" :data-count="s.value">{{ s.value.toLocaleString('id-ID') }}</p>
          <p class="text-[13px] font-medium" :class="s.tone">{{ s.note }}</p>
        </div>
        <div class="flex flex-col gap-1.5 rounded-[18px] bg-dark p-5">
          <p class="text-sm text-sage">Rata-rata confidence</p>
          <p class="text-[32px] leading-tight font-bold text-lime tabular-nums" data-count="92" data-suffix="%">92%</p>
          <p class="text-[13px] font-medium text-sage">Model AI v1.0</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        <section class="card p-6">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="text-lg font-semibold">Deteksi 7 hari terakhir</h2>
            <p class="text-sm text-muted"><span class="font-semibold text-ink tabular-nums">{{ weekTotal }}</span> deteksi</p>
          </div>
          <div class="mt-2 flex gap-4 text-xs text-muted">
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-lime" /> Sehat</span>
            <span class="flex items-center gap-1.5"><span class="size-2.5 rounded-sm bg-danger" /> Sakit</span>
          </div>
          <div class="chart mt-5 flex h-56 items-end gap-3 sm:gap-5" role="img" :aria-label="`Grafik deteksi harian, total ${weekTotal}`">
            <div v-for="[day, total, sick] in weeklyDetections" :key="day" class="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span class="text-xs font-semibold tabular-nums">{{ total }}</span>
              <div class="bar flex w-full max-w-12 flex-col overflow-hidden rounded-t-lg" :style="{ height: (total / max) * 85 + '%' }">
                <div class="bg-danger" :style="{ flex: sick }" />
                <div class="bg-lime" :style="{ flex: total - sick }" />
              </div>
              <span class="text-xs text-muted">{{ day }}</span>
            </div>
          </div>
        </section>

        <section class="meters card flex flex-col gap-3.5 p-6">
          <h2 class="text-base font-semibold">Penyakit paling sering</h2>
          <div v-for="[name, count] in top" :key="name" class="flex flex-col gap-1.5">
            <div class="flex justify-between text-sm"><span>{{ name }}</span><span class="font-semibold tabular-nums">{{ count }}</span></div>
            <div class="h-2 rounded-full bg-lime-soft"><div class="meter h-full rounded-full bg-lime" :style="{ width: (count / top[0][1]) * 100 + '%' }" /></div>
          </div>
        </section>
      </div>

      <section class="card px-6 pt-5 pb-3">
        <div class="hidden items-center gap-3.5 py-2.5 text-xs font-semibold tracking-wide text-faint uppercase sm:flex" aria-hidden="true">
          <span class="flex-1">Tumbuhan</span>
          <span class="w-16 shrink-0 text-center">Tingkatan</span>
          <span class="mr-15 ml-25 w-20 shrink-0 text-center">Status</span>
          <span class="w-16 shrink-0 text-center">Aksi</span>
        </div>
        <div v-for="d in recent" :key="d.id" class="flex items-center gap-3.5 border-t border-line py-3.5">
          <LeafThumb :color="d.leaf" />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[15px] font-semibold">{{ d.plant }} · {{ d.result }}</span>
            <span class="block truncate text-[13px] text-faint">{{ d.by }} · {{ d.date }}</span>
          </span>
          <span class="hidden w-16 shrink-0 text-center text-sm font-semibold tabular-nums sm:block">{{ d.confidence }}%</span>
          <span class="shrink-0 text-center sm:mr-15 sm:ml-24 sm:w-20"><span :class="d.healthy ? 'pill-ok' : 'pill-sick'">{{ d.healthy ? 'Sehat' : 'Sakit' }}</span></span>
          <span class="shrink-0 text-center sm:w-16">
            <button type="button" class="inline-grid size-9 sm:size-8 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-bg hover:text-dark" :aria-label="`Detail deteksi ${d.plant}`" title="Detail" aria-haspopup="dialog" @click="open(d, $event)"><Icon name="eye" :size="16" /></button>
          </span>
        </div>
      </section>
    </div>

    <!-- Teleported: <main> children get reveal transforms, which would trap a fixed element inside them -->
    <Teleport to="body">
      <AnimatePresence>
        <motion.div
          v-if="sel"
          key="backdrop"
          :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="{ duration: reduce ? 0 : 0.24, ease: 'linear' }"
          class="fixed inset-0 z-50 grid place-items-center bg-dark/40 p-3 backdrop-blur-sm sm:p-4"
          @click.self="close"
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="detail-title"
            :initial="{ opacity: 0, y: 28, scale: 0.95, maxWidth: '520px' }"
            :animate="{ opacity: 1, y: 0, scale: 1, maxWidth: wide ? '960px' : '520px' }"
            :exit="{ opacity: 0, y: 12, scale: 0.98, transition: { duration: reduce ? 0 : 0.16, ease: [0.4, 0, 1, 1] } }"
            :transition="openSpring"
            class="w-full origin-bottom overflow-hidden will-change-transform rounded-[22px] bg-white shadow-[0_32px_64px_-16px_rgba(13,31,21,.35)]"
            data-lenis-prevent
          >
            <div ref="scroller" class="max-h-[calc(100dvh-32px)] overflow-y-auto overscroll-contain">
            <div>
            <motion.div class="relative overflow-hidden" :initial="{ height: 144 }" :animate="{ height: wide ? 112 : 144 }" :transition="spring">
              <LeafArt :spots="!sel.healthy" />
              <motion.button
                ref="closeBtn" type="button" aria-label="Tutup detail"
                :while-hover="{ rotate: 90 }" :while-press="{ scale: 0.9 }" :transition="closeSpring"
                class="absolute top-4 right-4 z-20 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-sm"
                @click="close"
              ><Icon name="close" :size="18" /></motion.button>
              <span class="absolute bottom-3 left-4" :class="sel.healthy ? 'pill-ok' : 'pill-sick'">{{ sel.healthy ? 'Sehat' : 'Sakit' }}</span>
            </motion.div>

            <div class="flex flex-col gap-5 p-5 sm:p-6">
              <div class="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p class="tag">Deteksi #{{ sel.id }}{{ info ? ' · Info penyakit' : full ? ' · Hasil lengkap' : '' }}</p>
                  <h2 id="detail-title" class="mt-1 text-2xl font-bold">{{ sel.plant }} · {{ sel.result }}</h2>
                  <p v-if="disease(sel)" class="mt-1 text-sm text-muted"><i>{{ disease(sel).latin }}</i> · {{ disease(sel).type }}</p>
                </div>
                <p v-if="full" class="text-sm text-muted">{{ sel.by }} · {{ sel.date }} · <span class="font-semibold text-ink">{{ sel.confidence }}%</span></p>
              </div>

              <AnimatePresence mode="wait">
              <motion.div v-if="info" key="info" v-pop-in class="flex flex-col gap-5"
                :initial="view.initial" :animate="view.animate" :exit="view.exit">
                <DiseaseDetails :d="info" />
                <div class="flex flex-wrap gap-2.5">
                  <button type="button" class="btn-ghost !h-10 text-[13px]" @click="closeInfo"><Icon name="back" :size="14" /> Kembali ke {{ full ? 'hasil lengkap' : 'ringkasan' }}</button>
                </div>
              </motion.div>

              <motion.div v-else-if="!full" key="ringkas" v-pop-in class="flex flex-col gap-5"
                :initial="view.initial" :animate="view.animate" :exit="view.exit">

              <dl class="grid grid-cols-2 gap-3">
                <motion.div v-for="([k, v], i) in [['Pengguna', sel.by], ['Waktu', sel.date], ['Confidence', sel.confidence + '%'], ['Durasi analisis', sel.duration]]" :key="k"
                  :initial="{ opacity: 0, y: 8 }" :animate="{ opacity: 1, y: 0 }" :transition="t(0.14 + i * 0.05)"
                  class="rounded-[14px] bg-bg p-3.5">
                  <dt class="text-xs text-faint">{{ k }}</dt>
                  <dd class="mt-0.5 text-sm font-semibold tabular-nums" v-bind="k === 'Confidence' ? { 'data-count': sel.confidence, 'data-suffix': '%' } : {}">{{ v }}</dd>
                </motion.div>
              </dl>

              <div class="flex flex-col gap-2.5">
                <h3 class="text-sm font-semibold">Probabilitas</h3>
                <div v-for="([name, pct], i) in [[sel.result, sel.confidence], ...sel.others]" :key="name" class="flex flex-col gap-1">
                  <div class="flex justify-between text-[13px]"><span :class="i === 0 && 'font-semibold'">{{ name }}</span><span class="font-semibold tabular-nums">{{ pct }}%</span></div>
                  <div class="h-2 rounded-full bg-lime-soft">
                    <motion.div :initial="{ width: 0 }" :animate="{ width: pct + '%' }" :transition="{ ...t(0.26 + i * 0.08), duration: reduce ? 0 : 0.7 }"
                      class="h-full rounded-full" :class="i === 0 ? (sel.healthy ? 'bg-lime' : 'bg-danger') : 'bg-sage'" />
                  </div>
                </div>
              </div>

              <p v-if="disease(sel)" class="rounded-[14px] border border-line p-4 text-[13px] leading-5 text-muted">{{ disease(sel).short }}</p>

              <div class="flex flex-wrap justify-end gap-2.5">
                <button v-if="disease(sel)" type="button" class="btn-ghost !h-10 text-[13px]" @click="openInfo(disease(sel))">Info penyakit</button>
                <button type="button" class="btn-dark !h-10 text-[13px]" @click="toggleFull">Lihat hasil lengkap</button>
              </div>
              </motion.div>

              <motion.div v-else key="lengkap" v-pop-in class="flex flex-col gap-5"
                :initial="view.initial" :animate="view.animate" :exit="view.exit">
                <ResultDetails :d="sel" :on-more="openInfo" />
                <div class="flex flex-wrap gap-2.5">
                  <button type="button" class="btn-ghost !h-10 text-[13px]" @click="toggleFull"><Icon name="back" :size="14" /> Kembali ke ringkasan</button>
                </div>
              </motion.div>
              </AnimatePresence>
            </div>
            </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </Teleport>
  </AppLayout>
</template>
