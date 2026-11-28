<script setup>
// Detection detail popup for users (Dashboard + Riwayat). Built on AdminModal: motion in/out, its own Lenis
// scroll, GSAP entrance + count-up. "Baca selengkapnya" swaps to the disease info instead of stacking popups.
import { ref, watch } from 'vue'
import { motion } from 'motion-v'
import AdminModal from './AdminModal.vue'
import Icon from './Icon.vue'
import LeafArt from './LeafArt.vue'
import ResultDetails from './ResultDetails.vue'
import DiseaseDetails from './DiseaseDetails.vue'
import { findDisease } from '../data'
import { reduce } from '../motion'

// d: the detection to show (null = closed). onDownload / onRemove: when given, show those buttons (Riwayat).
const props = defineProps({ d: Object, onDownload: Function, onRemove: Function })
const emit = defineEmits(['close'])

const info = ref(null)
const dir = ref(1)
const showInfo = (dis) => ((dir.value = 1), (info.value = dis))
const hideInfo = () => ((dir.value = -1), (info.value = null))
const diseaseOf = (d) => (d.healthy ? null : findDisease(d.slug))
const pcId = (d) => `#PC-${String(d.id).padStart(4, '0')}`
const bar = (delay) => ({ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] })
// every open starts on the detail view
watch(
  () => props.d,
  () => ((info.value = null), (dir.value = 1)),
)
</script>

<template>
  <AdminModal
    :open="!!d" :view="info ? 'info' : 'detail'" :dir="dir"
    :label="d ? (info ? `Info penyakit ${info.name}` : `Detail deteksi ${pcId(d)}`) : ''"
    @close="emit('close')"
  >
    <!-- Disease info, opened from "Baca selengkapnya" -->
    <div v-if="d && info" class="flex flex-col gap-5">
      <div class="pr-12">
        <p class="tag">Detail deteksi {{ pcId(d) }} · Info penyakit</p>
        <p class="mt-1 text-[13px] text-muted">{{ d.plant }} · {{ d.date }}</p>
      </div>
      <DiseaseDetails :d="info" />
      <div class="flex flex-wrap gap-2.5">
        <button type="button" class="btn-ghost !h-10 text-[13px]" @click="hideInfo"><Icon name="back" :size="14" /> Kembali ke detail</button>
      </div>
    </div>

    <!-- Detection detail: same content as /riwayat/:id -->
    <div v-else-if="d" class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <!-- pr-12 leaves room for the popup's close button; the buttons sit below it, so they don't need it -->
        <div class="pr-12">
          <p class="tag">Detail deteksi {{ pcId(d) }}</p>
          <h2 class="mt-1 text-2xl font-bold">{{ d.plant }} · {{ d.result }}</h2>
          <p class="mt-1 text-[13px] text-muted">{{ d.date }}</p>
        </div>
        <div v-if="onDownload || onRemove" class="flex flex-wrap gap-2.5 sm:mt-13">
          <motion.button v-if="onDownload" type="button" :while-press="{ scale: 0.97 }" class="btn-ghost !h-10 text-[13px]" @click="onDownload(d)"><Icon name="download" :size="14" /> Unduh</motion.button>
          <motion.button v-if="onRemove" type="button" :while-press="{ scale: 0.97 }" class="btn-danger !h-10 text-[13px]" @click="onRemove(d)"><Icon name="trash" :size="14" /> Hapus riwayat</motion.button>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-[300px_1fr]">
        <section class="card flex flex-col gap-3.5 p-[18px]">
          <div class="h-[180px] overflow-hidden rounded-[14px]"><LeafArt :spots="!d.healthy" ring /></div>
          <span :class="d.healthy ? 'pill-ok' : 'pill-sick'" class="w-fit">{{ d.healthy ? 'Tanaman sehat' : 'Penyakit terdeteksi' }}</span>
          <div>
            <h3 class="text-[22px] font-bold">{{ d.result }}</h3>
            <p class="text-sm text-muted">{{ d.healthy ? `Tanpa gejala penyakit · Tanaman ${d.plant.toLowerCase()}` : (diseaseOf(d) ? `${diseaseOf(d).alias} · ` : '') + `Tanaman ${d.plant.toLowerCase()}` }}</p>
          </div>
          <div class="flex justify-between text-sm">
            <span class="text-muted">Confidence model</span>
            <span class="font-bold tabular-nums" :data-count="d.confidence" data-suffix="%">{{ d.confidence }}%</span>
          </div>
          <div class="h-2.5 rounded-full bg-lime-soft">
            <motion.div :initial="{ width: 0 }" :animate="{ width: d.confidence + '%' }" :transition="bar(0.2)" class="h-full rounded-full bg-lime" />
          </div>
          <div class="flex flex-col gap-1.5 rounded-xl bg-bg p-3.5 text-[13px]">
            <p class="font-semibold">Kemungkinan lain</p>
            <div v-for="([name, pct], i) in d.others" :key="name" class="flex flex-col gap-1">
              <div class="flex justify-between text-muted"><span>{{ name }}</span><span class="font-semibold tabular-nums">{{ pct }}%</span></div>
              <div class="h-1.5 rounded-full bg-white">
                <motion.div :initial="{ width: 0 }" :animate="{ width: pct + '%' }" :transition="bar(0.35 + i * 0.08)" class="h-full rounded-full bg-sage" />
              </div>
            </div>
          </div>
          <div class="flex flex-col gap-1.5 rounded-xl bg-bg p-3.5 text-[13px]">
            <p class="font-semibold">Detail pemeriksaan</p>
            <div class="flex justify-between"><span class="text-muted">Waktu proses</span><span class="font-semibold">{{ d.duration }}</span></div>
            <div class="flex justify-between"><span class="text-muted">Model</span><span class="font-semibold">PlantCare AI v1.0</span></div>
            <div class="flex justify-between"><span class="text-muted">ID deteksi</span><span class="font-semibold">{{ pcId(d) }}</span></div>
          </div>
        </section>

        <ResultDetails :d="d" :on-more="showInfo" />
      </div>
    </div>
  </AdminModal>
</template>
