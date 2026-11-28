<script setup>
import AppLayout from '../components/AppLayout.vue'
import Icon from '../components/Icon.vue'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { liveDetection } from '../liveDetection'
import { getDetection } from '../detectionHistory'

const route = useRoute()
const d = ref(null)
const loading = ref(true)
watch(() => route.fullPath, async () => {
  loading.value = true
  try {
    d.value = route.params.id ? await getDetection(String(route.params.id)) : liveDetection.value
  } catch {
    d.value = null
  } finally {
    loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <AppLayout active="deteksi">
    <div v-if="loading" class="card p-10 text-center">Memuat hasil analisis…</div>
    <div v-else-if="!d" class="card p-10 text-center">
      <p class="font-semibold">Hasil analisis tidak ditemukan.</p>
      <RouterLink to="/riwayat" class="mt-3 inline-block text-sm font-semibold text-leaf">Buka riwayat</RouterLink>
    </div>

    <template v-else>
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <RouterLink :to="route.params.id ? '/riwayat' : '/deteksi'" class="flex items-center gap-1.5 text-[13px] font-semibold text-leaf">
            <Icon name="back" :size="14" /> Kembali ke {{ route.params.id ? 'riwayat' : 'deteksi' }}
          </RouterLink>
          <h1 class="mt-1 text-3xl font-bold">Hasil Deteksi</h1>
        </div>
        <RouterLink to="/deteksi" class="btn-ghost">Deteksi Ulang</RouterLink>
      </div>

      <div class="grid flex-1 gap-5 xl:grid-cols-[380px_1fr]">
        <section class="card flex flex-col gap-3.5 p-[18px]">
          <div class="h-[280px] overflow-hidden rounded-[14px] bg-lime-soft">
            <img :src="d.imageUrl" alt="Foto daun yang dianalisis" class="size-full object-contain" />
          </div>
          <span :class="d.status === 'belum_dapat_dipastikan' ? 'pill-sick' : 'pill-ok'" class="w-fit">
            {{ d.status === 'belum_dapat_dipastikan' ? 'Belum dapat dipastikan' : 'Kemungkinan kondisi' }}
          </span>
          <div>
            <h2 class="text-[26px] font-bold">{{ d.condition }}</h2>
            <p class="text-sm text-muted">Tanaman: {{ d.plant }}</p>
          </div>
          <div class="rounded-xl bg-bg p-3.5 text-sm leading-6 text-muted">
            <p class="font-semibold text-ink">Dasar identifikasi</p>
            <p>{{ d.reason }}</p>
          </div>
          <p class="text-xs leading-5 text-faint">Identifikasi awal oleh {{ d.model }}. Tersimpan di Riwayat browser ini dan bisa berubah setelah pemeriksaan langsung.</p>
        </section>

        <div class="flex flex-col gap-5">
          <section class="card flex flex-col gap-4 p-4 sm:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid size-9 place-items-center rounded-[10px] bg-lime-soft text-leaf"><Icon name="book" :size="18" /></span>
              <h2 class="text-lg font-semibold">Informasi Penyakit</h2>
            </div>
            <div class="grid gap-4 md:grid-cols-3">
              <div class="rounded-[14px] bg-bg p-4">
                <h3 class="text-[11px] font-semibold tracking-[.08em] text-leaf uppercase">Gejala terlihat</h3>
                <ul class="mt-1.5 list-disc pl-4 text-[13px] leading-[21px]">
                  <li v-for="item in d.observations" :key="item">{{ item }}</li>
                </ul>
              </div>
              <div class="rounded-[14px] bg-bg p-4">
                <h3 class="text-[11px] font-semibold tracking-[.08em] text-leaf uppercase">Kemungkinan penyebab</h3>
                <p class="mt-1.5 text-[13px] leading-[21px]">{{ d.cause }}</p>
              </div>
              <div class="rounded-[14px] bg-bg p-4">
                <h3 class="text-[11px] font-semibold tracking-[.08em] text-leaf uppercase">Karakteristik umum</h3>
                <p class="mt-1.5 text-[13px] leading-[21px]">{{ d.characteristics }}</p>
              </div>
            </div>
          </section>

          <section class="card flex flex-1 flex-col gap-4 p-4 sm:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid size-9 place-items-center rounded-[10px] bg-lime text-dark"><Icon name="bulb" :size="18" /></span>
              <h2 class="text-lg font-semibold">Rekomendasi</h2>
            </div>
            <div class="grid gap-6 md:grid-cols-2">
              <div>
                <h3 class="text-[15px] font-semibold">Penanganan awal</h3>
                <ol class="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-[13px] leading-[22px] text-muted">
                  <li v-for="item in d.initial_actions" :key="item">{{ item }}</li>
                </ol>
              </div>
              <div>
                <h3 class="text-[15px] font-semibold">Pencegahan</h3>
                <ul class="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[13px] leading-[22px] text-muted">
                  <li v-for="item in d.prevention" :key="item">{{ item }}</li>
                </ul>
              </div>
            </div>
            <p class="mt-auto rounded-xl bg-[#FFF7E6] px-3.5 py-2.5 text-[13px] leading-5 text-[#7A5A12]">
              Hasil ini adalah dugaan awal dari foto. Untuk tindakan lanjutan atau gejala berat, konsultasikan dengan penyuluh pertanian setempat.
            </p>
          </section>
        </div>
      </div>
    </template>
  </AppLayout>
</template>
