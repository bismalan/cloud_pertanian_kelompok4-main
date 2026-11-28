<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { gsap } from 'gsap'
import { motion, AnimatePresence } from 'motion-v'
import { useLenis } from 'lenis/vue'
import AppLayout from '../../components/AppLayout.vue'
import LeafThumb from '../../components/LeafThumb.vue'
import Icon from '../../components/Icon.vue'
import AdminModal from '../../components/AdminModal.vue'
import DiseaseDetails from '../../components/DiseaseDetails.vue'
import DiseaseForm from '../../components/DiseaseForm.vue'
import { diseases, findDisease } from '../../data'
import { reduce } from '../../motion'
import { confirmDialog } from '../../confirm'

const sev = { Rendah: 'pill-ok', Sedang: 'inline-flex min-w-16 justify-center rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-semibold text-warn', Tinggi: 'pill-sick' }

// Toast after saving (from the add page via ?saved=, or from the edit popup).
const savedName = findDisease(useRoute().query.saved)?.name
const saved = ref(savedName ? `${savedName} tersimpan` : '')
let toastTimer = setTimeout(() => (saved.value = ''), 3000)
// text: full message (e.g. "Early Blight dihapus"); a bare name means it was saved
const toast = (text) => {
  saved.value = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (saved.value = ''), 3000)
}

// One popup for both actions; switching detail ⇄ edit swaps the content in place.
const cur = ref(null)
const mode = ref('detail')
const dir = ref(1)
const formKey = ref(0) // remount the form each time so it starts from the saved data
let cameFromDetail = false
const openPop = (d, m) => {
  cur.value = d
  mode.value = m
  dir.value = 1
  cameFromDetail = false
  formKey.value++
}
const toEdit = () => {
  cameFromDetail = true
  formKey.value++
  dir.value = 1
  mode.value = 'edit'
}
const closePop = () => ((cur.value = null), (adding.value = false))

// "Tambah Penyakit" uses the same popup with an empty form.
const adding = ref(false)
const openAdd = () => {
  cur.value = null
  adding.value = true
  dir.value = 1
  formKey.value++
}
// After adding: Lenis glides the page to the new row, GSAP slides it in and fades a highlight out.
const pageLenis = useLenis()
const onAdded = async (slug) => {
  closePop()
  toast(`${findDisease(slug)?.name} tersimpan`)
  await nextTick()
  const row = list.value?.querySelector(`[data-slug="${slug}"]`)
  if (!row) return
  if (pageLenis.value) pageLenis.value.scrollTo(row, { offset: -160, duration: 1, immediate: reduce })
  else row.scrollIntoView({ block: 'center' })
  if (reduce) return
  gsap.timeline({ delay: 0.25 })
    .fromTo(row, { opacity: 0, x: -16, backgroundColor: '#eef6e2' }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' })
    .to(row, { backgroundColor: 'rgba(238,246,226,0)', duration: 1.6, ease: 'power1.inOut', clearProps: 'backgroundColor' }, '+=0.6')
}
const cancelEdit = () => {
  if (!cameFromDetail) return closePop()
  dir.value = -1
  mode.value = 'detail'
}
const onSaved = () => {
  toast(`${cur.value.name} tersimpan`)
  closePop()
}

// shortcut: deletes from memory only; call the cloud API DELETE endpoint here.
const removeDisease = async (d) => {
  const ok = await confirmDialog({
    title: `Hapus ${d.name}?`,
    message: 'Penyakit ini akan hilang dari Info Penyakit dan tidak lagi muncul sebagai penyakit serupa.',
  })
  if (!ok) return
  const row = list.value?.querySelector(`[data-slug="${d.slug}"]`)
  // GSAP: the row slides out and collapses before it leaves the list
  if (row && !reduce) await gsap.to(row, { opacity: 0, x: 24, height: 0, paddingTop: 0, paddingBottom: 0, duration: 0.35, ease: 'power2.in' })
  diseases.splice(diseases.indexOf(d), 1)
  diseases.forEach((x) => (x.similar = x.similar.filter((s) => s !== d.slug)))
  toast(`${d.name} dihapus`)
}

const list = ref()
let ctx
onMounted(() => {
  if (reduce) return
  ctx = gsap.context(() => gsap.from('.row', { opacity: 0, x: -20, duration: 0.5, ease: 'power2.out', stagger: 0.06, delay: 0.2 }), list.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <AppLayout admin active="admin-penyakit">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold">Data Penyakit</h1>
        <p class="mt-1 text-[15px] text-muted">{{ diseases.length }} penyakit yang dikenali model dan tampil di Info Penyakit.</p>
      </div>
      <motion.button
        type="button" aria-haspopup="dialog"
        :while-hover="{ y: -1 }" :while-press="{ scale: 0.97 }"
        :transition="reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 28 }"
        class="btn-dark !pr-2.5" @click="openAdd"
      >
        Tambah Penyakit
        <motion.span
          :animate="{ rotate: adding ? 135 : 0 }" :transition="reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 22 }"
          class="grid size-6.5 place-items-center rounded-full bg-lime text-dark"
        ><Icon name="plus" :size="14" /></motion.span>
      </motion.button>
    </div>

    <section ref="list" class="card px-6 pt-2 pb-2">
      <div class="hidden items-center gap-4 border-b border-line py-2.5 text-xs font-semibold tracking-wide text-faint uppercase sm:flex md:gap-8" aria-hidden="true">
        <span class="flex-1 text-left">Nama Penyakit</span>
        <span class="w-[110px] shrink-0 text-center">Keparahan</span>
        <span class="w-[110px] shrink-0 text-center">Aksi</span>
      </div>
      <div v-for="d in diseases" :key="d.slug" :data-slug="d.slug" class="row flex items-center gap-4 border-b border-line py-3.5 last:border-b-0 md:gap-8">
        <span class="flex min-w-0 flex-1 items-center gap-3">
          <img v-if="d.image" :src="d.image" alt="" class="size-[46px] shrink-0 rounded-xl object-cover" />
          <LeafThumb v-else :color="d.leaf" :bg="d.band" />
          <span class="min-w-0">
            <span class="block truncate text-[15px] font-semibold">{{ d.name }} <span v-if="d.alias" class="font-normal text-muted">· {{ d.alias }}</span></span>
            <span class="block truncate text-[13px] text-faint"><i v-if="d.latin">{{ d.latin }} · </i>{{ d.plant }} · {{ d.type }}</span>
          </span>
        </span>
        <span class="hidden w-[110px] shrink-0 justify-center sm:flex">
          <span :class="sev[d.severity]">{{ d.severity }}</span>
        </span>
        <span class="flex shrink-0 items-center justify-center gap-0.5 sm:w-[110px] sm:gap-1">
          <button type="button" class="grid size-9 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-bg hover:text-dark sm:size-8" :aria-label="`Detail ${d.name}`" title="Detail" aria-haspopup="dialog" @click="openPop(d, 'detail')">
            <Icon name="eye" :size="16" />
          </button>
          <button type="button" class="grid size-9 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-bg hover:text-dark sm:size-8" :aria-label="`Edit ${d.name}`" title="Edit" aria-haspopup="dialog" @click="openPop(d, 'edit')">
            <Icon name="edit" :size="16" />
          </button>
          <button type="button" class="grid size-9 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger sm:size-8" :aria-label="`Hapus ${d.name}`" title="Hapus" @click="removeDisease(d)">
            <Icon name="trash" :size="16" />
          </button>
        </span>
      </div>
    </section>

    <AdminModal
      :open="!!cur || adding" :view="adding ? 'add' : mode" :dir="dir"
      :label="adding ? 'Tambah penyakit' : cur ? `${mode === 'edit' ? 'Edit' : 'Detail'} ${cur.name}` : ''"
      @close="closePop"
    >
      <div v-if="adding" class="flex flex-col gap-5">
        <div class="pr-12">
          <p class="tag">Tambah penyakit</p>
          <h2 class="mt-1 text-2xl font-bold">Penyakit baru</h2>
          <p class="mt-1 text-[13px] text-muted">Akan langsung tampil di Info Penyakit setelah disimpan.</p>
        </div>
        <DiseaseForm :key="formKey" @saved="onAdded" @cancel="closePop" />
      </div>
      <div v-else-if="cur && mode === 'detail'" class="flex flex-col gap-5">
        <div class="pr-12">
          <p class="tag">Detail penyakit</p>
          <p class="mt-1 text-[13px] text-muted">Tampilan yang dilihat pengguna di Info Penyakit.</p>
        </div>
        <DiseaseDetails :d="cur" />
        <div class="flex flex-wrap justify-end gap-2.5">
          <button type="button" class="btn-ghost !h-10 text-[13px]" @click="closePop">Tutup</button>
          <button type="button" class="btn-dark !h-10 text-[13px]" @click="toEdit"><Icon name="edit" :size="14" class="text-lime" /> Edit penyakit</button>
        </div>
      </div>
      <div v-else-if="cur" class="flex flex-col gap-5">
        <div class="pr-12">
          <p class="tag">Edit penyakit</p>
          <h2 class="mt-1 text-2xl font-bold">{{ cur.name }}</h2>
        </div>
        <DiseaseForm :key="formKey" :slug="cur.slug" @saved="onSaved" @cancel="cancelEdit" />
      </div>
    </AdminModal>

    <AnimatePresence>
      <motion.p
        v-if="saved"
        :initial="{ opacity: 0, y: 16 }" :animate="{ opacity: 1, y: 0 }" :exit="{ opacity: 0, y: 16 }"
        :transition="{ duration: reduce ? 0 : 0.25 }"
        role="status" class="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl bg-dark px-4 py-3 text-sm font-medium text-white shadow-lg"
      ><Icon name="check" :size="16" class="text-lime" /> {{ saved }}</motion.p>
    </AnimatePresence>
  </AppLayout>
</template>
