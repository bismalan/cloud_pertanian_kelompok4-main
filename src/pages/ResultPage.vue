<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '../components/AppLayout.vue'
import Icon from '../components/Icon.vue'
import LeafArt from '../components/LeafArt.vue'
import ResultDetails from '../components/ResultDetails.vue'
import { findDetection, findDisease } from '../data'
import { confirmDialog } from '../confirm'

// One page for both "Hasil Deteksi" (/hasil/:id) and "Detail Riwayat" (/riwayat/:id).
const route = useRoute()
const router = useRouter()
const fromHistory = computed(() => !!route.meta.fromHistory)
const d = computed(() => findDetection(route.params.id))
const disease = computed(() => (d.value && !d.value.healthy ? findDisease(d.value.slug) : null))

// shortcut: "Unduh PDF" uses the browser's print-to-PDF; generate a real PDF server-side if needed.
const print = () => window.print()

// shortcut: delete only navigates back; call the cloud database DELETE endpoint here.
const remove = async () => {
  const ok = await confirmDialog({ title: 'Hapus hasil deteksi?', message: `Hasil ${d.value.plant} · ${d.value.result} akan dihapus dari riwayat.` })
  if (ok) router.push('/riwayat')
}
</script>

<template>
  <AppLayout :active="fromHistory ? 'riwayat' : 'deteksi'">
    <div v-if="!d" class="card p-10 text-center">
      <p class="font-semibold">Hasil deteksi tidak ditemukan.</p>
      <RouterLink to="/riwayat" class="mt-2 inline-block text-sm font-semibold text-leaf">Buka riwayat</RouterLink>
    </div>

    <template v-else>
      <p class="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn" role="status">
        Data contoh untuk demonstrasi tampilan. Foto unggahan belum dianalisis model AI; jenis tanaman, penyakit, dan persentase di halaman ini tidak berasal dari foto Anda.
      </p>
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <RouterLink :to="fromHistory ? '/riwayat' : '/deteksi'" class="flex items-center gap-1.5 text-[13px] font-semibold text-leaf">
            <Icon name="back" :size="14" /> Kembali ke {{ fromHistory ? 'riwayat' : 'deteksi' }}
          </RouterLink>
          <h1 class="mt-1 text-3xl font-bold">{{ fromHistory ? `Detail Deteksi #PC-${String(d.id).padStart(4, '0')}` : 'Hasil Deteksi' }}</h1>
        </div>
        <div class="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto [&>*]:whitespace-nowrap max-sm:[&>*]:!gap-1.5 max-sm:[&>*]:!px-3 max-sm:[&>*]:!text-[13px]">
          <template v-if="fromHistory">
            <button class="btn-ghost" @click="print">Unduh PDF</button>
            <button class="btn-danger" @click="remove">Hapus</button>
          </template>
          <template v-else>
            <RouterLink to="/deteksi" class="btn-ghost">Deteksi Ulang</RouterLink>
            <span class="btn-dark">Hasil contoh</span>
          </template>
        </div>
      </div>

      <div class="grid flex-1 gap-5 xl:grid-cols-[380px_1fr]">
        <!-- Prediction -->
        <section class="card flex flex-col gap-3.5 p-[18px]">
          <div class="h-[220px] overflow-hidden rounded-[14px]"><LeafArt :spots="!d.healthy" ring /></div>
          <span :class="d.healthy ? 'pill-ok' : 'pill-sick'" class="w-fit">{{ d.healthy ? 'Tanaman sehat' : 'Penyakit terdeteksi' }}</span>
          <div>
            <h2 class="text-[26px] font-bold">{{ d.result }}</h2>
            <p class="text-sm text-muted">{{ d.healthy ? `Tanpa gejala penyakit · Tanaman ${d.plant.toLowerCase()}` : (disease ? `${disease.alias} · ` : '') + `Tanaman ${d.plant.toLowerCase()}` }}</p>
          </div>
          <div class="flex justify-between text-sm"><span class="text-muted">Persentase contoh</span><span class="font-bold">{{ d.confidence }}%</span></div>
          <div class="h-2.5 rounded-full bg-lime-soft"><div class="h-full rounded-full bg-lime" :style="{ width: d.confidence + '%' }" /></div>
          <div class="flex flex-col gap-1.5 rounded-xl bg-bg p-3.5 text-[13px]">
            <template v-if="fromHistory">
              <p class="font-semibold">Detail pemeriksaan</p>
              <div class="flex justify-between"><span class="text-muted">Tanggal</span><span class="font-semibold">{{ d.date }}</span></div>
              <div class="flex justify-between"><span class="text-muted">Waktu proses</span><span class="font-semibold">{{ d.duration }}</span></div>
              <div class="flex justify-between"><span class="text-muted">Model</span><span class="font-semibold">PlantCare AI v1.0</span></div>
              <div class="flex justify-between"><span class="text-muted">ID deteksi</span><span class="font-semibold">#PC-{{ String(d.id).padStart(4, '0') }}</span></div>
            </template>
            <template v-else>
              <p class="font-semibold">Kemungkinan lain</p>
              <div v-for="[name, pct] in d.others" :key="name" class="flex justify-between text-muted"><span>{{ name }}</span><span class="font-semibold">{{ pct }}%</span></div>
            </template>
          </div>
        </section>

        <ResultDetails :d="d" />
      </div>
    </template>
  </AppLayout>
</template>
