<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '../components/AppLayout.vue'
import Icon from '../components/Icon.vue'
import CameraCapture from '../components/CameraCapture.vue'
import { liveDetection } from '../liveDetection'
import { saveDetection } from '../detectionHistory'

const router = useRouter()
const MAX_BYTES = 5 * 1024 * 1024
const file = ref(null)
const preview = ref('')
const dims = ref('')
const error = ref('')
const analyzing = ref(false)

const mq = matchMedia('(max-width: 639px)')
const isMobile = ref(mq.matches)
const onMq = (event) => (isMobile.value = event.matches)
onMounted(() => mq.addEventListener('change', onMq))
const camOff = ref('')
const showCam = computed(() => isMobile.value && !camOff.value && !preview.value)

function clearPhoto() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  file.value = null
  dims.value = ''
  error.value = ''
}

function pick(event) {
  useFile(event.target.files?.[0] || event.dataTransfer?.files?.[0])
  if (event.target instanceof HTMLInputElement) event.target.value = ''
}

function useFile(selected) {
  if (!selected) return
  error.value = ''
  if (!/^image\/(jpeg|png)$/.test(selected.type)) {
    error.value = 'Format harus JPG atau PNG.'
    return
  }
  if (selected.size > MAX_BYTES) {
    error.value = 'Ukuran foto maksimal 5 MB.'
    return
  }

  clearPhoto()
  file.value = selected
  preview.value = URL.createObjectURL(selected)
  const currentPreview = preview.value
  const img = new Image()
  img.onload = () => {
    if (preview.value === currentPreview) dims.value = `${img.naturalWidth} x ${img.naturalHeight} px`
  }
  img.onerror = () => {
    if (preview.value !== currentPreview) return
    clearPhoto()
    error.value = 'Foto tidak dapat dibuka. Pilih file JPG atau PNG lain.'
  }
  img.src = currentPreview
}

function imageToBase64(selected) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Foto tidak dapat dibaca.'))
    reader.readAsDataURL(selected)
  })
}

async function analyze() {
  if (!file.value || analyzing.value) return
  const selected = file.value
  analyzing.value = true
  error.value = ''
  try {
    const imageBase64 = await imageToBase64(selected)
    const response = await fetch('/api/detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mimeType: selected.type, imageBase64 }),
    })
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'Analisis gagal.')
    if (file.value === selected) {
      const result = { ...body, imageUrl: `data:${selected.type};base64,${imageBase64}` }
      liveDetection.value = await saveDetection(result)
      router.push(`/riwayat/${liveDetection.value.id}`)
    }
  } catch (failure) {
    if (file.value === selected) error.value = failure.message || 'Analisis gagal.'
  } finally {
    analyzing.value = false
  }
}

const sizeLabel = computed(() => (file.value ? (file.value.size / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB' : ''))
onBeforeUnmount(() => {
  mq.removeEventListener('change', onMq)
  if (preview.value) URL.revokeObjectURL(preview.value)
})
</script>

<template>
  <AppLayout active="deteksi">
    <div>
      <h1 class="text-3xl font-bold">Deteksi Tanaman</h1>
      <p class="mt-1 text-[15px] text-muted">Unggah foto daun untuk melihat pratinjau.</p>
    </div>

    <div class="grid flex-1 gap-5 xl:grid-cols-[1fr_360px]">
      <section class="card flex flex-col gap-4 p-5">
        <CameraCapture v-if="showCam" @capture="useFile" @unavailable="(message) => (camOff = message)" />
        <p v-if="isMobile && camOff && !preview" class="flex gap-2 rounded-xl bg-warn-soft px-3.5 py-3 text-[13px] leading-5 text-warn" role="status">
          <Icon name="alert" :size="16" class="mt-0.5 shrink-0" /> {{ camOff }}
        </p>
        <label
          v-if="!showCam"
          class="relative grid min-h-[360px] flex-1 cursor-pointer place-items-center overflow-hidden rounded-[14px] bg-[#D7E8BF]"
          :class="!preview && 'border-2 border-dashed border-[#C6DDA6] bg-lime-soft'"
          @dragover.prevent
          @drop.prevent="pick"
        >
          <input type="file" accept="image/jpeg,image/png" class="absolute inset-0 cursor-pointer opacity-0" aria-label="Pilih foto daun" @change="pick" />
          <img v-if="preview" :src="preview" alt="Foto daun yang dipilih" class="absolute inset-0 size-full object-contain" />
          <span v-else class="flex flex-col items-center gap-2.5 p-6 text-center">
            <span class="grid size-15 place-items-center rounded-full bg-dark text-lime"><Icon name="upload" :size="22" /></span>
            <span class="font-semibold">Klik atau tarik foto daun ke sini</span>
            <span class="text-sm text-muted">JPG atau PNG, maks. 5 MB</span>
          </span>
        </label>
        <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>

        <div v-if="file" class="flex flex-wrap items-center gap-3">
          <div class="flex-1">
            <p class="font-semibold">{{ file.name }}</p>
            <p class="text-[13px] text-faint">{{ sizeLabel }} · {{ dims }}</p>
          </div>
          <label class="btn-ghost">
            Ganti foto
            <input type="file" accept="image/jpeg,image/png" class="sr-only" @change="pick" />
          </label>
          <button type="button" class="btn-dark" :disabled="analyzing" @click="analyze">
            {{ analyzing ? 'Menganalisis…' : 'Analisis foto' }}
          </button>
          <button v-if="isMobile && !camOff" type="button" class="btn-dark" @click="clearPhoto">
            <Icon name="camera" :size="16" class="text-lime" /> Ambil foto ulang
          </button>
        </div>
      </section>

      <div class="flex flex-col gap-5">
        <section class="card flex flex-col gap-3.5 p-6" role="status">
          <h2 class="text-base font-semibold">Analisis dengan Gemini</h2>
          <p class="text-sm leading-6 text-muted">Pilih foto, lalu tekan Analisis foto. Foto dikirim ke Gemini melalui server proyek. Hasil akan tampil di halaman berikutnya sebagai identifikasi awal.</p>
        </section>
        <section class="card flex flex-1 flex-col gap-3.5 p-6">
          <h2 class="text-base font-semibold">Tips foto</h2>
          <ul class="flex flex-col gap-2 text-sm text-muted">
            <li v-for="tip in ['Foto satu daun yang bergejala', 'Cahaya alami, tidak silau', 'Latar belakang polos', 'Daun memenuhi bingkai, fokus tajam', 'Format JPG/PNG, maks. 5 MB']" :key="tip" class="flex gap-2.5">
              <Icon name="check" :size="16" class="mt-0.5 shrink-0 text-leaf" /> {{ tip }}
            </li>
          </ul>
        </section>
      </div>
    </div>
  </AppLayout>
</template>

