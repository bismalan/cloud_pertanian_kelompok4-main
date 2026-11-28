<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '../components/AppLayout.vue'
import Icon from '../components/Icon.vue'
import Dropdown from '../components/Dropdown.vue'
import { confirmDialog } from '../confirm'
import { listDetections, deleteDetection } from '../detectionHistory'

const items = ref([])
const loading = ref(true)
const error = ref('')
const status = ref('semua')
const plant = ref('Semua tanaman')
const period = ref('30 hari terakhir')
const plantOptions = computed(() => ['Semua tanaman', ...new Set(items.value.map((d) => d.plant))])
const periodOptions = ['30 hari terakhir', '7 hari terakhir', 'Semua waktu']

onMounted(async () => {
  try { items.value = await listDetections() }
  catch { error.value = 'Riwayat browser tidak dapat dibuka.' }
  finally { loading.value = false }
})

const isHealthy = (d) => d.condition.toLowerCase() === 'sehat'
const rows = computed(() => items.value.filter((d) =>
  (status.value === 'semua' || (status.value === 'sehat') === isHealthy(d)) &&
  (plant.value === 'Semua tanaman' || d.plant === plant.value) &&
  (period.value === 'Semua waktu' || Date.now() - new Date(d.createdAt).getTime() <= (period.value === '7 hari terakhir' ? 7 : 30) * 86400000),
))
const chips = computed(() => [
  ['semua', `Semua (${items.value.length})`],
  ['sehat', `Sehat (${items.value.filter(isHealthy).length})`],
  ['sakit', `Lainnya (${items.value.filter((d) => !isHealthy(d)).length})`],
])

async function remove(d) {
  const ok = await confirmDialog({ title: 'Hapus riwayat deteksi?', message: `Hasil ${d.plant} · ${d.condition} akan dihapus dari browser ini.` })
  if (!ok) return
  try {
    await deleteDetection(d.id)
    items.value = items.value.filter((item) => item.id !== d.id)
  } catch { error.value = 'Gagal menghapus riwayat.' }
}

function download(d) {
  const content = [
    `Tanaman: ${d.plant}`,
    `Kemungkinan kondisi: ${d.condition}`,
    `Tanggal: ${new Date(d.createdAt).toLocaleString('id-ID')}`,
    `Model: ${d.model}`,
    `Gejala terlihat: ${d.observations.join('; ')}`,
    `Dasar identifikasi: ${d.reason}`,
    `Kemungkinan penyebab: ${d.cause}`,
    `Karakteristik umum: ${d.characteristics}`,
    `Penanganan awal: ${d.initial_actions.join('; ')}`,
    `Pencegahan: ${d.prevention.join('; ')}`,
  ].join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `deteksi-${d.id}.txt` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
</script>

<template>
  <AppLayout active="riwayat">
    <div>
      <h1 class="text-3xl font-bold">Riwayat Deteksi</h1>
      <p class="mt-1 text-[15px] text-muted">Hasil analisis tersimpan di browser perangkat ini.</p>
    </div>
    <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
    <div class="flex flex-wrap items-center gap-2.5">
      <button v-for="[key, label] in chips" :key="key" :class="status === key ? 'chip-active' : 'chip'" @click="status = key">{{ label }}</button>
      <div class="flex-1" />
      <Dropdown v-model="plant" :options="plantOptions" label="Filter tanaman" />
      <Dropdown v-model="period" :options="periodOptions" label="Periode" />
    </div>
    <section class="card overflow-x-auto px-4 py-1.5 md:px-6">
      <table class="w-full text-left md:min-w-[860px]">
        <thead><tr class="border-b border-line text-[13px] text-faint">
          <th class="py-3 font-semibold">Tanaman</th>
          <th class="hidden px-3 text-center font-semibold md:table-cell">Hasil</th>
          <th class="hidden px-3 text-center font-semibold md:table-cell">Model</th>
          <th class="hidden px-3 text-center font-semibold md:table-cell">Tanggal</th>
          <th class="px-2 text-center font-semibold">Status</th>
          <th class="px-2 text-center font-semibold">Aksi</th>
        </tr></thead>
        <tbody>
          <tr v-for="d in rows" :key="d.id" class="border-b border-line last:border-0">
            <td class="py-3"><div class="flex items-center gap-3">
              <img :src="d.imageUrl" alt="Foto daun" class="size-10 rounded-lg object-cover" />
              <div class="min-w-0"><p class="text-sm font-semibold">{{ d.plant }}<span class="font-normal text-muted md:hidden"> · {{ d.condition }}</span></p><p class="text-xs text-faint">{{ new Date(d.createdAt).toLocaleDateString('id-ID') }}</p></div>
            </div></td>
            <td class="hidden px-3 text-center text-sm md:table-cell">{{ d.condition }}</td>
            <td class="hidden px-3 text-center text-[13px] md:table-cell">{{ d.model }}</td>
            <td class="hidden px-3 text-center text-[13px] text-muted md:table-cell">{{ new Date(d.createdAt).toLocaleString('id-ID') }}</td>
            <td class="px-2 text-center"><span :class="d.status === 'belum_dapat_dipastikan' ? 'pill-sick' : 'pill-ok'">{{ d.status === 'belum_dapat_dipastikan' ? 'Belum pasti' : 'Dugaan awal' }}</span></td>
            <td class="px-2 text-center"><span class="flex items-center justify-center gap-1">
              <RouterLink :to="`/riwayat/${d.id}`" class="grid size-8 place-items-center rounded-lg text-muted hover:bg-bg hover:text-dark" :aria-label="`Lihat detail ${d.plant}`" title="Lihat detail"><Icon name="eye" :size="16" /></RouterLink>
              <button type="button" class="grid size-8 place-items-center rounded-lg text-muted hover:bg-bg hover:text-dark" :aria-label="`Unduh deteksi ${d.plant}`" title="Unduh" @click="download(d)"><Icon name="download" :size="16" /></button>
              <button type="button" class="grid size-8 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" :aria-label="`Hapus deteksi ${d.plant}`" title="Hapus" @click="remove(d)"><Icon name="trash" :size="16" /></button>
            </span></td>
          </tr>
          <tr v-if="!rows.length"><td colspan="6" class="py-10 text-center text-sm text-muted">{{ loading ? 'Memuat riwayat…' : 'Belum ada hasil deteksi untuk filter ini.' }}</td></tr>
        </tbody>
      </table>
    </section>
    <p class="text-[13px] text-muted">Menampilkan {{ rows.length }} dari {{ items.length }} deteksi</p>
  </AppLayout>
</template>
