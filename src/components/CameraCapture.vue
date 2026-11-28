<script setup>
// Live camera viewfinder for the Deteksi page on phones. Emits `capture` with a JPEG File (or the
// gallery pick), or `unavailable` with a reason so the page can fall back to the normal upload.
// Browsers only allow the camera on https or localhost; elsewhere it falls back to the normal upload.
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import Icon from './Icon.vue'
import { reduce } from '../motion'

const emit = defineEmits(['capture', 'unavailable'])

const video = ref()
const live = ref(false)
const flash = ref(false)
const facing = ref('environment')
const canFlip = ref(false)
let stream = null
let busy = false

function stop() {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  live.value = false
}

const reasonFor = (err) =>
  ({
    NotAllowedError: 'Izin kamera ditolak. Aktifkan di pengaturan browser, atau unggah foto dari galeri.',
    NotFoundError: 'Kamera tidak ditemukan di perangkat ini. Unggah foto dari galeri.',
    OverconstrainedError: 'Kamera tidak ditemukan di perangkat ini. Unggah foto dari galeri.',
    NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, atau unggah foto.',
  })[err?.name] || 'Kamera tidak bisa dibuka. Unggah foto dari galeri.'

async function start() {
  stop()
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    return emit('unavailable', 'Kamera langsung butuh koneksi aman (https). Unggah foto dari galeri.')
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing.value }, width: { ideal: 1920 }, height: { ideal: 1920 } },
      audio: false,
    })
    if (!video.value) return stop() // left the page while the permission prompt was open
    video.value.srcObject = stream
    await video.value.play()
    live.value = true
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput')
    canFlip.value = cams.length > 1
  } catch (err) {
    stop()
    emit('unavailable', reasonFor(err))
  }
}

const flip = () => {
  facing.value = facing.value === 'environment' ? 'user' : 'environment'
  start()
}

async function shoot() {
  const v = video.value
  if (!live.value || busy || !v.videoWidth) return
  busy = true
  flash.value = true
  setTimeout(() => (flash.value = false), reduce ? 0 : 160)
  const canvas = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight })
  canvas.getContext('2d').drawImage(v, 0, 0)
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9))
  stop() // camera light off as soon as we have the frame
  busy = false
  if (blob) emit('capture', new File([blob], `kamera-${new Date().toTimeString().slice(0, 8).replaceAll(":", "")}.jpg`, { type: 'image/jpeg' }))
}

const fromGallery = (e) => {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (f) emit('capture', f)
}

// Release the camera when the tab is hidden (app switch / lock screen), reopen when back.
const onVisibility = () => (document.hidden ? stop() : start())

onMounted(() => {
  start()
  document.addEventListener('visibilitychange', onVisibility)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility)
  stop()
})

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 26 }
</script>

<template>
  <div class="relative aspect-[3/4] w-full overflow-hidden rounded-[14px] bg-dark">
    <!-- plain <video> (not motion.video): the ref must be the element for srcObject / play() -->
    <video
      ref="video"
      playsinline
      muted
      autoplay
      aria-label="Pratinjau kamera"
      class="absolute inset-0 size-full object-cover transition-[opacity,scale] duration-500 ease-out motion-reduce:transition-none"
      :class="live ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'"
      :style="facing === 'user' ? { transform: 'scaleX(-1)' } : null"
    />

    <!-- waiting for the stream / permission prompt -->
    <div v-if="!live" class="absolute inset-0 grid place-items-center text-center text-sm text-sage">
      <span class="flex flex-col items-center gap-3">
        <span class="size-8 animate-spin rounded-full border-3 border-lime border-r-transparent" />
        Membuka kamera…
      </span>
    </div>

    <!-- framing guide -->
    <div v-if="live" class="pointer-events-none absolute inset-0 grid place-items-center">
      <div class="relative h-[62%] w-[72%] rounded-[22px] border-2 border-white/70 shadow-[0_0_0_999px_rgba(13,31,21,.25)]" />
      <p class="absolute top-4 rounded-full bg-dark/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">Arahkan ke satu daun yang bergejala</p>
    </div>

    <AnimatePresence>
      <motion.div v-if="flash" key="flash" :initial="{ opacity: 0.9 }" :animate="{ opacity: 0.9 }" :exit="{ opacity: 0 }" :transition="{ duration: reduce ? 0 : 0.25 }" class="absolute inset-0 bg-white" />
    </AnimatePresence>

    <!-- controls -->
    <div class="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-dark/80 to-transparent px-6 pt-10 pb-5">
      <label class="grid size-12 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur focus-within:outline-3 focus-within:outline-lime" title="Upload dari galeri">
        <Icon name="image" :size="20" />
        <span class="sr-only">Upload dari galeri</span>
        <input type="file" accept="image/jpeg,image/png" class="sr-only" @change="fromGallery" />
      </label>

      <motion.button
        type="button" aria-label="Ambil foto"
        :disabled="!live"
        :while-press="{ scale: 0.88 }" :transition="spring"
        class="grid size-[72px] cursor-pointer place-items-center rounded-full border-4 border-white/90 disabled:opacity-50"
        @click="shoot"
      ><span class="size-[54px] rounded-full bg-white" /></motion.button>

      <motion.button
        v-if="canFlip" type="button" aria-label="Ganti kamera"
        :while-press="{ rotate: 180, scale: 0.92 }" :transition="spring"
        class="grid size-12 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur"
        @click="flip"
      ><Icon name="flip" :size="20" /></motion.button>
      <span v-else class="size-12" aria-hidden="true" />
    </div>
  </div>
</template>
