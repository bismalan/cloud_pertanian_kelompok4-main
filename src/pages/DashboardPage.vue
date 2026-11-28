<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppLayout from '../components/AppLayout.vue'
import DetectionModal from '../components/DetectionModal.vue'
import Icon from '../components/Icon.vue'
import LeafThumb from '../components/LeafThumb.vue'
import { detections } from '../data'
import { countUp, reduce } from '../motion'

gsap.registerPlugin(ScrollTrigger)

const recent = detections.slice(0, 5)
const stats = [
  { label: 'Total deteksi', value: 24, note: '+5 minggu ini', tone: 'text-leaf' },
  { label: 'Tanaman sehat', value: 15, note: '62% dari total', tone: 'text-leaf' },
  { label: 'Terindikasi penyakit', value: 9, note: 'Perlu ditangani', tone: 'text-danger' },
]
const top = [['Early Blight', 4], ['Late Blight', 3], ['Karat Daun', 2]]
// Detail popup: see DetectionModal.
const sel = ref(null)

// Same motion as the admin Ringkasan: numbers count up, meters grow when scrolled into view.
const root = ref()
let ctx
onMounted(() => {
  ctx = gsap.context(() => {
    countUp(gsap, root.value)
    if (reduce) return
    gsap.from('.meter', {
      scaleX: 0, transformOrigin: 'left', duration: 1, ease: 'power2.out', stagger: 0.08,
      scrollTrigger: { trigger: '.meters', start: 'top 90%' },
    })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())

const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <AppLayout active="dashboard">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold">Selamat datang, Tamu</h1>
        <p class="mt-1 text-[15px] text-muted">Mode Tamu · Cek kesehatan tanamanmu hari ini. Riwayat tersimpan di browser ini.</p>
      </div>
      <span class="rounded-[10px] border border-line bg-white px-3.5 py-2 text-[13px] font-medium">{{ today }}</span>
    </div>

    <div ref="root" class="flex flex-1 flex-col gap-6">
    <p class="rounded-xl border border-lime-border bg-lime-soft px-4 py-3 text-sm text-leaf">Angka dan daftar di dashboard ini adalah contoh tampilan. Hasil analisismu ada di Riwayat Deteksi pada browser ini.</p>
    <div class="grid grid-cols-2 gap-5 xl:grid-cols-4">
      <div v-for="s in stats" :key="s.label" class="card flex flex-col gap-1.5 p-5">
        <p class="text-sm text-muted">{{ s.label }}</p>
        <p class="text-[32px] leading-tight font-bold tabular-nums" :data-count="s.value">{{ s.value }}</p>
        <p class="text-[13px] font-medium" :class="s.tone">{{ s.note }}</p>
      </div>
      <div class="flex flex-col gap-1.5 rounded-[18px] bg-dark p-5">
        <p class="text-sm text-sage">Rata-rata confidence</p>
        <p class="text-[32px] leading-tight font-bold text-lime tabular-nums" data-count="92" data-suffix="%">92%</p>
        <p class="text-[13px] font-medium text-sage">Model AI v1.0</p>
      </div>
    </div>

    <div class="grid flex-1 grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
      <section class="card px-6 pt-5 pb-3">
        <div class="flex items-center justify-between pb-2">
          <h2 class="text-lg font-semibold">Deteksi terbaru</h2>
          <RouterLink to="/riwayat" class="text-sm font-semibold text-leaf">Lihat semua</RouterLink>
        </div>
        <div class="hidden items-center gap-3.5 py-2.5 text-xs font-semibold tracking-wide text-faint uppercase sm:flex" aria-hidden="true">
          <span class="flex-1">Tumbuhan</span>
          <span class="w-30 shrink-0 text-center">Tingkatan</span>
          <span class="ml-6 w-20 shrink-0 text-center">Status</span>
          <span class="shrink-0 text-center sm:ml-6 sm:w-25">Aksi</span>
        </div>
        <div v-for="d in recent" :key="d.id" class="flex items-center gap-3.5 border-t border-line py-3.5">
          <LeafThumb :color="d.leaf" />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[15px] font-semibold">{{ d.plant }} · {{ d.result }}</span>
            <span class="block truncate text-[13px] text-faint">{{ d.date }}</span>
          </span>
          <span class="hidden w-30 shrink-0 text-center text-sm font-semibold tabular-nums sm:block">{{ d.confidence }}%</span>
          <span class="shrink-0 text-center sm:ml-6 sm:w-20"><span :class="d.healthy ? 'pill-ok' : 'pill-sick'">{{ d.healthy ? 'Sehat' : 'Sakit' }}</span></span>
          <span class="shrink-0 text-center sm:ml-6 sm:w-25">
            <button type="button" class="inline-grid size-9 cursor-pointer place-items-center sm:size-8 rounded-lg text-muted transition hover:bg-bg hover:text-dark" :aria-label="`Detail deteksi ${d.plant}`" title="Detail" aria-haspopup="dialog" @click="sel = d"><Icon name="eye" :size="16" /></button>
          </span>
        </div>
      </section>

      <div class="flex flex-col gap-5">
        <section class="flex flex-col gap-2.5 rounded-[18px] bg-gradient-to-br from-dark to-dark-2 p-6">
          <h2 class="text-xl font-bold text-white">Periksa tanaman sekarang</h2>
          <p class="text-sm leading-[22px] text-[#C4D4C8]">Unggah foto daun, hasil keluar dalam hitungan detik.</p>
          <RouterLink to="/deteksi" class="btn-lime mt-1 w-fit"><Icon name="upload" :size="16" /> Unggah Foto Daun</RouterLink>
        </section>
        <section class="meters card flex flex-1 flex-col gap-3.5 p-6">
          <h2 class="text-base font-semibold">Penyakit paling sering</h2>
          <div v-for="[name, count] in top" :key="name" class="flex flex-col gap-1.5">
            <div class="flex justify-between text-sm"><span>{{ name }}</span><span class="font-semibold tabular-nums">{{ count }}</span></div>
            <div class="h-2 rounded-full bg-lime-soft"><div class="meter h-full rounded-full bg-lime" :style="{ width: (count / 6) * 100 + '%' }" /></div>
          </div>
        </section>
      </div>
    </div>
    </div>

    <DetectionModal :d="sel" @close="sel = null" />
  </AppLayout>
</template>
