<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import AppLayout from '../../components/AppLayout.vue'
import AdminModal from '../../components/AdminModal.vue'
import Icon from '../../components/Icon.vue'
import { adminUsers } from '../../data'
import { confirmDialog } from '../../confirm'
import { reduce } from '../../motion'

const users = ref(adminUsers.map((u) => ({ ...u })))
const q = ref('')
const status = ref('semua')
const editFields = [['name', 'Nama lengkap', 'text'], ['email', 'Email', 'email']]
const rows = computed(() => {
  const term = q.value.trim().toLowerCase()
  return users.value.filter(
    (u) =>
      (status.value === 'semua' || (status.value === 'aktif') === u.active) &&
      (!term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)),
  )
})
const chips = computed(() => [
  ['semua', `Semua (${users.value.length})`],
  ['aktif', `Aktif (${users.value.filter((u) => u.active).length})`],
  ['nonaktif', `Nonaktif (${users.value.filter((u) => !u.active).length})`],
])
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('')
const t = (d = 0) => ({ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : d, ease: [0.2, 0.7, 0.2, 1] })

// shortcut: edits and deletes live only in memory; send them to the cloud database API.
// Popup (AdminModal) handles Esc, focus, Lenis and the enter/exit motion, same as Data Penyakit.
const draft = ref(null)
const saved = ref('')
let toastTimer
const close = () => (draft.value = null)
const edit = (u) => (draft.value = { ...u, password: '' })
const save = () => {
  const { password, ...data } = draft.value
  const i = users.value.findIndex((u) => u.id === data.id)
  if (i !== -1) users.value[i] = data
  close()
  saved.value = data.name
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (saved.value = ''), 2600)
}

onBeforeUnmount(() => clearTimeout(toastTimer))

const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30, mass: 0.8 }
// Form rows rise in one after another once the dialog lands.
const field = (i) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: reduce ? 0 : 0.32, delay: reduce ? 0 : 0.08 + i * 0.045, ease: [0.22, 1, 0.36, 1] },
})
const remove = async (u) => {
  const ok = await confirmDialog({ title: `Hapus akun ${u.name}?`, message: 'Semua riwayat dan foto pengguna ini akan dihapus permanen.', confirmText: 'Hapus akun' })
  if (ok) users.value = users.value.filter((x) => x.id !== u.id)
}
</script>

<template>
  <AppLayout admin active="admin-pengguna">
    <div>
      <h1 class="text-3xl font-bold">Pengguna</h1>
      <p class="mt-1 text-[15px] text-muted">Kelola akun petani yang memakai PlantCare.</p>
    </div>

    <div class="flex flex-wrap items-center gap-2.5">
      <button v-for="[key, label] in chips" :key="key" :class="status === key ? 'chip-active' : 'chip'" @click="status = key">{{ label }}</button>
      <div class="flex-1" />
      <label class="flex h-10 w-full items-center gap-2 rounded-[10px] border border-line bg-white px-3 sm:w-72">
        <Icon name="search" :size="16" class="text-faint" />
        <span class="sr-only">Cari pengguna</span>
        <input v-model="q" class="w-full bg-transparent text-[13px] outline-none placeholder:text-faint" placeholder="Cari nama atau email…" />
      </label>
    </div>

    <section class="card overflow-hidden">
      <div class="hidden grid-cols-[2fr_110px_110px_110px_110px] gap-x-8 border-b border-line px-6 py-3 text-xs font-semibold tracking-wide text-faint uppercase md:grid lg:grid-cols-[2fr_140px_140px_140px_140px] lg:gap-x-16">
        <span>Pengguna</span><span class="text-center">Deteksi</span><span class="text-center">Bergabung</span><span class="text-center">Status</span><span class="text-center">Aksi</span>
      </div>
      <AnimatePresence>
        <motion.div
          v-for="(u, i) in rows"
          :key="u.id"
          layout
          :initial="{ opacity: 0, y: 8 }"
          :animate="{ opacity: 1, y: 0 }"
          :exit="{ opacity: 0, x: -16 }"
          :transition="t(i * 0.03)"
          class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line px-6 py-3.5 last:border-b-0 md:grid-cols-[2fr_110px_110px_110px_110px] md:gap-x-8 lg:grid-cols-[2fr_140px_140px_140px_140px] lg:gap-x-16"
        >
          <span class="flex min-w-0 items-center gap-3">
            <span class="grid size-9.5 shrink-0 place-items-center rounded-full bg-lime-soft text-sm font-bold text-leaf">{{ initials(u.name) }}</span>
            <span class="min-w-0">
              <span class="block truncate text-[15px] font-semibold">{{ u.name }}</span>
              <span class="block truncate text-[13px] text-faint">{{ u.email }}</span>
            </span>
          </span>
          <span class="hidden text-center text-sm font-semibold tabular-nums md:block">{{ u.detections }}</span>
          <span class="hidden text-center text-sm text-muted md:block">{{ u.joined }}</span>
          <button
            role="switch"
            :aria-checked="u.active"
            :aria-label="`Status ${u.name}`"
            class="col-start-1 row-start-2 ml-12.5 flex w-fit cursor-pointer items-center gap-2 text-[13px] font-medium md:col-start-auto md:row-start-auto md:ml-0 md:w-[100px] md:justify-self-center"
            @click="u.active = !u.active"
          >
            <span class="flex h-5.5 w-9.5 rounded-full p-0.5 transition-colors" :class="u.active ? 'justify-end bg-lime' : 'justify-start bg-field'">
              <motion.span layout :transition="t()" class="size-4.5 rounded-full bg-white shadow" />
            </span>
            <span :class="u.active ? 'text-leaf' : 'text-muted'">{{ u.active ? 'Aktif' : 'Nonaktif' }}</span>
          </button>
          <span class="col-start-2 row-start-1 flex items-center gap-0.5 md:col-start-auto md:row-start-auto md:justify-center md:gap-1">
            <button class="grid size-8 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-bg hover:text-dark" :aria-label="`Edit ${u.name}`" title="Edit akun" aria-haspopup="dialog" @click="edit(u)">
              <Icon name="edit" :size="16" />
            </button>
            <button class="grid size-8 cursor-pointer place-items-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger" :aria-label="`Hapus ${u.name}`" title="Hapus akun" @click="remove(u)">
              <Icon name="trash" :size="16" />
            </button>
          </span>
        </motion.div>
      </AnimatePresence>
      <p v-if="!rows.length" class="px-6 py-10 text-center text-sm text-muted">Tidak ada pengguna yang cocok.</p>
    </section>

    <AdminModal :open="!!draft" view="edit" :label="draft ? `Edit akun ${draft.name}` : ''" width="600px" @close="close">
      <div v-if="draft" class="flex flex-col gap-5">
        <!-- Header: same layout as Edit penyakit -->
        <div class="flex items-center gap-3.5 pr-12">
          <motion.span
            :initial="{ scale: 0.6, opacity: 0 }" :animate="{ scale: 1, opacity: 1 }" :transition="{ ...spring, delay: reduce ? 0 : 0.05 }"
            class="grid size-12 shrink-0 place-items-center rounded-full bg-lime text-base font-bold text-dark"
          >{{ initials(draft.name || '?') }}</motion.span>
          <div class="min-w-0">
            <p class="tag">Edit akun</p>
            <h2 class="mt-1 truncate text-2xl font-bold">{{ draft.name || 'Tanpa nama' }}</h2>
            <p class="text-[13px] text-muted">Bergabung {{ draft.joined }} · {{ draft.detections }} deteksi</p>
          </div>
        </div>

        <form class="flex flex-col gap-5" @submit.prevent="save">
          <section class="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <motion.label v-for="([key, label, type], i) in editFields" :key="key" v-bind="field(i)" class="flex flex-col gap-1.5 text-sm font-semibold">
              {{ label }} *
              <input v-model="draft[key]" :type="type" required class="input" />
            </motion.label>
            <motion.label v-bind="field(editFields.length)" class="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">
              Kata sandi
              <input v-model="draft.password" type="password" autocomplete="new-password" placeholder="Kosongkan jika tidak diubah" class="input" />
            </motion.label>
          </section>

          <section class="card p-4 sm:p-6">
              <motion.label v-bind="field(editFields.length + 1)" class="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold">
                <span>
                  Akun aktif
                  <motion.span
                    :key="String(draft.active)" :initial="{ opacity: 0, y: -4 }" :animate="{ opacity: 1, y: 0 }" :transition="{ duration: reduce ? 0 : 0.2 }"
                    class="block text-xs font-normal" :class="draft.active ? 'text-leaf' : 'text-muted'"
                  >{{ draft.active ? 'Bisa masuk dan mendeteksi' : 'Tidak bisa masuk' }}</motion.span>
                </span>
                <input v-model="draft.active" type="checkbox" role="switch" class="peer sr-only" />
                <span
                  class="flex h-6 w-[42px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-lime"
                  :class="draft.active ? 'justify-end bg-lime' : 'justify-start bg-field'"
                >
                  <motion.span layout :transition="spring" class="size-[18px] rounded-full bg-white shadow" />
                </span>
              </motion.label>
          </section>

          <!-- Footer: same buttons as Edit penyakit -->
          <div class="sticky bottom-3 z-10 -mx-2 flex justify-end gap-2.5 rounded-2xl bg-bg/85 p-2 backdrop-blur-md">
            <motion.button type="button" :while-press="{ scale: 0.97 }" class="btn-ghost" @click="close">Batal</motion.button>
            <motion.button type="submit" :while-hover="{ y: -1 }" :while-press="{ scale: 0.97 }" :transition="spring" class="btn-dark shadow-[0_12px_24px_-12px_rgba(13,31,21,.5)]">
              <Icon name="check" :size="16" class="text-lime" /> Simpan perubahan
            </motion.button>
          </div>
        </form>
      </div>
    </AdminModal>

    <Teleport to="body">
      <AnimatePresence>
        <motion.p
          v-if="saved"
          key="saved-toast"
          :initial="{ opacity: 0, y: 16, scale: 0.96 }"
          :animate="{ opacity: 1, y: 0, scale: 1, transition: spring }"
          :exit="{ opacity: 0, y: 12, transition: { duration: reduce ? 0 : 0.18 } }"
          role="status" class="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl bg-dark px-4 py-3 text-sm font-medium text-white shadow-lg"
        ><Icon name="check" :size="16" class="text-lime" /> Akun {{ saved }} tersimpan</motion.p>
      </AnimatePresence>
    </Teleport>
  </AppLayout>
</template>
