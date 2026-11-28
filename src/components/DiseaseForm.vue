<script setup>
import { ref, reactive, computed, watch, nextTick, inject } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { gsap } from 'gsap'
import { useLenis } from 'lenis/vue'
import Icon from './Icon.vue'
import LeafArt from './LeafArt.vue'
import { diseases, findDisease } from '../data'
import { reduce } from '../motion'

// Add/edit form for a disease. Used by the /admin/penyakit/baru page and the edit popup on Data Penyakit.
const props = defineProps({ slug: String })
const emit = defineEmits(['saved', 'cancel'])
const existing = props.slug ? findDisease(props.slug) : null

const lines = (a = []) => a.join('\n')
const src = existing || {}
const f = reactive({
  name: src.name || '', alias: src.alias || '', latin: src.latin || '', plant: src.plant || '', type: src.type || 'Jamur',
  severity: src.severity || 'Sedang', short: src.short || '', about: src.about || '', cause: src.cause || '',
  symptoms: lines(src.symptoms), triggers: lines(src.triggers), treatment: lines(src.treatment), prevention: lines(src.prevention),
  similar: [...(src.similar || [])], image: src.image || '',
  // Summary cards on the detection result page (Gejala / Penyebab / Karakteristik).
  info: ['Gejala', 'Penyebab', 'Karakteristik'].map((t) => (src.info || []).find(([k]) => k === t)?.[1] || ''),
})

const others = computed(() => diseases.filter((d) => d.slug !== existing?.slug))
const plants = [...new Set(diseases.map((d) => d.plant))]
const error = ref('')
const imgError = ref('')
const severities = ['Rendah', 'Sedang', 'Tinggi']
const sevOpen = ref(false)

const MAX_MB = 2
function pickImage(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) return (imgError.value = 'File harus berupa gambar (JPG, PNG, WEBP).')
  if (file.size > MAX_MB * 1024 * 1024) return (imgError.value = `Ukuran gambar maksimal ${MAX_MB} MB.`)
  imgError.value = ''
  const r = new FileReader()
  r.onload = () => (f.image = r.result)
  r.readAsDataURL(file)
}

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const split = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean)

// Invalid field: Lenis glides to it (popup's own Lenis, or the page's), GSAP shakes it, then it gets focus.
const formEl = ref()
const bad = ref('')
const popLenis = inject('popLenis', null)
const pageLenis = useLenis()
async function flag(key, msg) {
  error.value = msg
  bad.value = key
  await nextTick()
  const el = formEl.value?.querySelector(`[data-k="${key}"]`)
  if (!el) return
  const l = popLenis ? popLenis() : pageLenis.value
  if (l) l.scrollTo(el, { offset: -120, duration: 0.8 })
  else el.scrollIntoView({ block: 'center' })
  el.focus({ preventScroll: true })
  if (!reduce) gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -8, 8, -5, 5, 0] }, duration: 0.45, ease: 'power1.out', delay: l ? 0.35 : 0 })
}
// Clear the warning as soon as the flagged field is filled in.
watch(f, () => {
  if (bad.value && String(f[bad.value]).trim()) bad.value = error.value = ''
})
const invalid = (k) => bad.value === k && '!border-danger ring-4 ring-danger/15'

function save() {
  const required = [['name', 'Nama penyakit'], ['plant', 'Tanaman'], ['type', 'Jenis patogen'], ['short', 'Ringkasan singkat'], ['about', 'Deskripsi']]
  const missing = required.find(([k]) => !f[k].trim())
  if (missing) return flag(missing[0], `${missing[1]} wajib diisi.`)
  const slug = existing?.slug || slugify(f.name)
  if (!slug) return flag('name', 'Nama penyakit harus berisi huruf atau angka.')
  if (!existing && (findDisease(slug) || slug === 'baru')) return flag('name', `Penyakit "${f.name}" sudah ada.`)

  const data = {
    name: f.name.trim(), alias: f.alias.trim(), latin: f.latin.trim(), plant: f.plant.trim(), type: f.type.trim(),
    severity: f.severity, short: f.short.trim(), about: f.about.trim(), cause: f.cause.trim(), image: f.image,
    symptoms: split(f.symptoms), triggers: split(f.triggers), treatment: split(f.treatment), prevention: split(f.prevention),
    similar: f.similar, info: ['Gejala', 'Penyebab', 'Karakteristik'].map((t, i) => [t, f.info[i].trim()]).filter(([, v]) => v),
  }
  if (existing) Object.assign(existing, data)
  else diseases.push({ slug, leaf: '#7A6A2A', band: '#E6F0D6', ...data })
  emit('saved', slug)
}

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 28 }
const fade = (d = 0.2) => ({ duration: reduce ? 0 : d, ease: [0.22, 1, 0.36, 1] })

const fields = [
  ['symptoms', 'Gejala', 'Bercak cokelat bulat dengan cincin konsentris.'],
  ['triggers', 'Kondisi pemicu', 'Suhu 24–29°C'],
  ['treatment', 'Penanganan (berurutan)', 'Pangkas dan buang daun yang bergejala.'],
  ['prevention', 'Pencegahan', 'Siram di pangkal batang, bukan dari atas daun.'],
]
</script>

<template>
  <form ref="formEl" class="flex flex-col gap-5" novalidate @submit.prevent="save">
    <!-- Header info: matches the top card on the user detail page -->
    <section class="card grid gap-6 p-4 sm:p-6 md:grid-cols-[240px_1fr]">
      <div class="flex flex-col gap-2.5">
        <p class="text-sm font-semibold">Gambar penyakit</p>
        <div class="relative h-40 overflow-hidden rounded-[14px] border border-line">
          <!-- crossfade + settle-in when the image is uploaded, replaced or removed -->
          <AnimatePresence mode="popLayout">
            <motion.div
              :key="f.image || 'art'"
              :initial="{ opacity: 0, scale: 1.06 }" :animate="{ opacity: 1, scale: 1 }" :exit="{ opacity: 0, scale: 0.98 }" :transition="fade(0.35)"
              class="absolute inset-0"
            >
              <img v-if="f.image" :src="f.image" alt="Pratinjau gambar penyakit" class="size-full object-cover" />
              <LeafArt v-else />
            </motion.div>
          </AnimatePresence>
        </div>
        <div class="flex gap-2">
          <motion.label :while-press="{ scale: 0.97 }" class="btn-ghost !h-10 flex-1 !px-3 text-[13px] focus-within:outline-3 focus-within:outline-lime">
            <Icon name="upload" :size="16" /> {{ f.image ? 'Ganti' : 'Unggah' }}
            <input type="file" accept="image/*" class="sr-only" @change="pickImage" />
          </motion.label>
          <AnimatePresence>
            <motion.button
              v-if="f.image" key="del" type="button"
              :initial="{ opacity: 0, width: 0 }" :animate="{ opacity: 1, width: 'auto' }" :exit="{ opacity: 0, width: 0 }" :transition="fade(0.25)"
              :while-press="{ scale: 0.97 }"
              class="btn-danger !h-10 overflow-hidden !px-3 text-[13px] whitespace-nowrap" @click="f.image = ''"
            >Hapus</motion.button>
          </AnimatePresence>
        </div>
        <p class="text-xs text-faint">JPG, PNG, atau WEBP, maks {{ MAX_MB }} MB.</p>
        <AnimatePresence>
          <motion.p
            v-if="imgError" key="img-err"
            :initial="{ opacity: 0, y: -4 }" :animate="{ opacity: 1, y: 0 }" :exit="{ opacity: 0 }" :transition="fade()"
            class="text-xs font-medium text-danger" role="alert"
          >{{ imgError }}</motion.p>
        </AnimatePresence>
      </div>

      <div class="grid content-start gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-sm font-semibold">Nama penyakit *
          <input v-model="f.name" data-k="name" :aria-invalid="bad === 'name'" class="input" :class="invalid('name')" placeholder="Early Blight" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-semibold">Nama lain
          <input v-model="f.alias" class="input" placeholder="Bercak Kering" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-semibold">Nama latin
          <input v-model="f.latin" class="input italic" placeholder="Alternaria solani" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-semibold">Tanaman *
          <input v-model="f.plant" data-k="plant" :aria-invalid="bad === 'plant'" class="input" :class="invalid('plant')" list="plants" placeholder="Tomat" />
          <datalist id="plants"><option v-for="p in plants" :key="p" :value="p" /></datalist>
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-semibold">Jenis patogen *
          <input v-model="f.type" data-k="type" :aria-invalid="bad === 'type'" class="input" :class="invalid('type')" list="types" placeholder="Jamur" />
          <datalist id="types"><option value="Jamur" /><option value="Jamur air" /><option value="Bakteri" /><option value="Virus" /></datalist>
        </label>
        <div class="flex flex-col gap-1.5 text-sm font-semibold">
          <span>Tingkat bahaya</span>
          <div class="relative">
            <button
              type="button"
              class="input flex cursor-pointer items-center justify-between gap-2 text-left"
              aria-haspopup="listbox"
              :aria-expanded="sevOpen"
              @click="sevOpen = !sevOpen"
            >
              <span>{{ f.severity }}</span>
              <motion.span :animate="{ rotate: sevOpen ? 180 : 0 }" :transition="spring" class="grid text-faint"><Icon name="caret" :size="16" /></motion.span>
            </button>
            <div v-if="sevOpen" class="fixed inset-0 z-10" @click="sevOpen = false" />
            <AnimatePresence>
              <motion.div
                v-if="sevOpen" key="sev-list"
                :initial="{ opacity: 0, y: -6, scale: 0.97 }" :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }" :exit="{ opacity: 0, y: -4, scale: 0.98, transition: fade(0.12) }"
                role="listbox" aria-label="Tingkat bahaya" class="absolute z-20 mt-1.5 w-full origin-top rounded-xl border border-field bg-white p-1.5 shadow-lg"
              >
                <motion.button
                  v-for="(s, i) in severities"
                  :key="s"
                  type="button"
                  role="option"
                  :aria-selected="f.severity === s"
                  :initial="{ opacity: 0, x: -6 }" :animate="{ opacity: 1, x: 0 }" :transition="{ ...fade(0.2), delay: reduce ? 0 : 0.03 + i * 0.03 }"
                  class="relative flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium"
                  @click="f.severity = s; sevOpen = false"
                >
                  <!-- the highlight slides between options as the selection changes -->
                  <motion.span v-if="f.severity === s" layout-id="sev-active" :transition="spring" class="absolute inset-0 rounded-lg bg-lime-soft" />
                  <span class="relative">{{ s }}</span>
                  <Icon v-if="f.severity === s" name="check" :size="16" class="relative ml-auto text-leaf" />
                </motion.button>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <label class="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">Ringkasan singkat * <span class="font-normal text-faint">tampil di kartu Info Penyakit</span>
          <input v-model="f.short" data-k="short" :aria-invalid="bad === 'short'" class="input" :class="invalid('short')" maxlength="120" placeholder="Bercak cokelat bercincin konsentris pada daun tua." />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">Deskripsi *
          <textarea v-model="f.about" data-k="about" :aria-invalid="bad === 'about'" rows="3" class="input !h-auto py-3" :class="invalid('about')" />
        </label>
      </div>
    </section>

    <!-- Body: matches the two columns on the user detail page -->
    <section class="card grid gap-5 p-4 sm:p-6 md:grid-cols-2">
      <p class="text-[13px] text-muted md:col-span-2">Untuk daftar, tulis satu poin per baris.</p>
      <label v-for="[key, label, ph] in fields" :key="key" class="flex flex-col gap-1.5 text-sm font-semibold">{{ label }}
        <textarea v-model="f[key]" rows="4" class="input !h-auto py-3 leading-6" :placeholder="ph" />
      </label>
      <label class="flex flex-col gap-1.5 text-sm font-semibold md:col-span-2">Penyebab &amp; penyebaran
        <textarea v-model="f.cause" rows="3" class="input !h-auto py-3" />
      </label>
      <fieldset v-if="others.length" class="md:col-span-2">
        <legend class="text-sm font-semibold">Penyakit serupa</legend>
        <div class="mt-2 flex flex-wrap gap-2">
          <motion.label
            v-for="o in others" :key="o.slug"
            :while-press="{ scale: 0.94 }" :animate="{ scale: 1 }" :transition="spring"
            :class="f.similar.includes(o.slug) ? 'chip-active' : 'chip'" class="gap-1.5 transition-colors focus-within:outline-3 focus-within:outline-lime"
          >
            <input v-model="f.similar" type="checkbox" :value="o.slug" class="sr-only" />
            <AnimatePresence>
              <motion.span
                v-if="f.similar.includes(o.slug)" key="tick"
                :initial="{ width: 0, opacity: 0 }" :animate="{ width: 14, opacity: 1 }" :exit="{ width: 0, opacity: 0 }" :transition="fade(0.2)"
                class="grid overflow-hidden text-lime"
              ><Icon name="check" :size="14" /></motion.span>
            </AnimatePresence>
            {{ o.name }}
          </motion.label>
        </div>
      </fieldset>
    </section>

    <section class="card grid gap-5 p-4 sm:p-6 md:grid-cols-3">
      <div class="md:col-span-3">
        <h2 class="text-base font-semibold">Ringkasan di halaman hasil deteksi</h2>
        <p class="text-[13px] text-muted">Tiga kartu singkat yang muncul setelah pengguna mendeteksi penyakit ini.</p>
      </div>
      <label v-for="(t, i) in ['Gejala', 'Penyebab', 'Karakteristik']" :key="t" class="flex flex-col gap-1.5 text-sm font-semibold">{{ t }}
        <textarea v-model="f.info[i]" rows="4" class="input !h-auto py-3" />
      </label>
    </section>

    <AnimatePresence>
      <motion.p
        v-if="error" key="form-err"
        :initial="{ opacity: 0, y: -6, scale: 0.98 }" :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }" :exit="{ opacity: 0, transition: fade(0.15) }"
        role="alert" class="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      ><Icon name="alert" :size="16" /> {{ error }}</motion.p>
    </AnimatePresence>

    <div class="sticky bottom-3 z-10 -mx-2 flex justify-end gap-2.5 rounded-2xl bg-bg/85 p-2 backdrop-blur-md">
      <motion.button type="button" :while-press="{ scale: 0.97 }" class="btn-ghost" @click="emit('cancel')">Batal</motion.button>
      <motion.button type="submit" :while-hover="{ y: -1 }" :while-press="{ scale: 0.97 }" :transition="spring" class="btn-dark shadow-[0_12px_24px_-12px_rgba(13,31,21,.5)]">
        <Icon name="check" :size="16" class="text-lime" /> {{ existing ? 'Simpan perubahan' : 'Tambah penyakit' }}
      </motion.button>
    </div>
  </form>
</template>
