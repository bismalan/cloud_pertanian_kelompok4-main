<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Icon from './Icon.vue'
import Logo from './Logo.vue'
import { user, notifications } from '../data'
import { motion, AnimatePresence } from 'motion-v'
import { reveal, reduce } from '../motion'

// Every app page: reveal the top-level blocks of <main>, staggered.
const main = ref()
let stops = []
onMounted(() => (stops = [...main.value.children].map((el, i) => reveal(el, Math.min(i, 5) * 0.07, 20))))
onBeforeUnmount(() => stops.forEach((s) => s?.()))

const props = defineProps({ active: { type: String, default: '' }, admin: Boolean })

const adminNav = [
  { key: 'admin', label: 'Ringkasan', icon: 'grid', to: '/admin' },
  { key: 'admin-pengguna', label: 'Pengguna', icon: 'shield', to: '/admin/pengguna' },
  { key: 'admin-penyakit', label: 'Data Penyakit', icon: 'db', to: '/admin/penyakit' },
]
const userNav = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid', to: '/dashboard' },
  { key: 'deteksi', label: 'Deteksi Tanaman', icon: 'upload', to: '/deteksi' },
  { key: 'riwayat', label: 'Riwayat Deteksi', icon: 'clock', to: '/riwayat' },
  { key: 'penyakit', label: 'Info Penyakit', icon: 'book', to: '/penyakit' },
]
const nav = props.admin ? adminNav : userNav

const menuOpen = ref(false)
const notifOpen = ref(false)
const items = ref(notifications.map((n) => ({ ...n })))
const unread = computed(() => items.value.filter((n) => n.unread).length)
const markAll = () => items.value.forEach((n) => (n.unread = false))

const notifIcon = {
  alert: ['bg-danger-soft text-danger', 'alert'],
  clock: ['bg-warn-soft text-warn', 'clock'],
  check: ['bg-lime-soft text-leaf', 'check'],
  book: ['bg-lime-soft text-leaf', 'book'],
}
</script>

<template>
  <div class="flex min-h-screen">
    <!-- Sidebar -->
    <div v-if="menuOpen" class="fixed inset-0 z-30 bg-dark/30 lg:hidden" @click="menuOpen = false" />
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-66 flex-col gap-1.5 border-r border-line bg-white px-4 py-6 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
      :class="menuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex items-center justify-between px-2 pb-6">
        <Logo :to="admin ? '/admin' : '/dashboard'" />
        <button class="lg:hidden" aria-label="Tutup menu" @click="menuOpen = false"><Icon name="close" /></button>
      </div>
      <p class="px-2 text-[11px] font-semibold tracking-widest text-faint">{{ admin ? 'ADMIN' : 'MENU' }}</p>
      <RouterLink
        v-for="item in nav"
        :key="item.key"
        :to="item.to"
        class="flex h-11.5 items-center gap-3 rounded-xl px-3.5 text-[15px] font-medium"
        :class="active === item.key ? 'bg-dark text-white' : 'text-muted hover:bg-bg'"
      >
        <Icon :name="item.icon" :size="18" :class="active === item.key && 'text-lime'" />
        {{ item.label }}
      </RouterLink>

      <div class="flex-1" />
      <RouterLink v-if="admin" to="/dashboard" class="rounded-[14px] bg-dark p-4 text-white">
        <p class="text-sm font-semibold text-lime">Mode admin</p>
        <p class="mt-1 text-[13px] leading-5 text-sage">Kembali ke tampilan pengguna →</p>
      </RouterLink>
      <div v-else class="rounded-[14px] bg-lime-soft p-4">
        <p class="text-sm font-semibold">Tips foto</p>
        <p class="mt-1 text-[13px] leading-5 text-muted">Satu daun, cahaya terang, latar polos agar hasil lebih akurat.</p>
      </div>
      <RouterLink
        to="/profil"
        class="mt-1.5 flex items-center gap-3 rounded-xl border-t border-line px-2 pt-4"
        :class="active === 'profil' && 'border-t-0 bg-lime-soft py-3'"
      >
        <span class="grid size-9.5 place-items-center rounded-full bg-lime text-sm font-bold text-dark">{{ user.initials }}</span>
        <span>
          <span class="block text-sm font-semibold">{{ user.name }}</span>
          <span class="block text-[13px] text-danger">Profil &amp; keluar</span>
        </span>
      </RouterLink>
    </aside>

    <!-- Main -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-20 flex h-19 items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-10">
        <div class="flex items-center gap-3">
          <button class="grid size-11 place-items-center rounded-xl border border-line bg-white lg:hidden" aria-label="Buka menu" @click="menuOpen = true">
            <Icon name="menu" />
          </button>
          <label class="hidden h-11 w-95 items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 md:flex">
            <Icon name="search" :size="16" class="text-faint" />
            <input class="w-full bg-transparent text-sm outline-none placeholder:text-faint" placeholder="Cari penyakit atau tanaman…" />
          </label>
        </div>
        <div class="relative flex items-center gap-3">
          <button
            class="relative grid size-11 place-items-center rounded-xl bg-white"
            :class="notifOpen ? 'border-2 border-lime' : 'border border-line'"
            :aria-expanded="notifOpen"
            aria-label="Notifikasi"
            @click="notifOpen = !notifOpen"
          >
            <Icon name="bell" :size="18" />
            <span v-if="unread" class="absolute top-2 right-2.5 size-2 rounded-full bg-lime" />
          </button>
          <RouterLink v-if="!admin" to="/deteksi" class="btn-dark !h-11 max-sm:!w-11 max-sm:!px-0 sm:!pr-2.5">
            <span class="sr-only sm:not-sr-only">Deteksi Baru</span>
            <span class="grid size-6.5 place-items-center rounded-full bg-lime text-dark"><Icon name="plus" :size="14" /></span>
          </RouterLink>

          <!-- Notification panel; the transparent layer closes it on outside click without dimming the page -->
          <div v-if="notifOpen" class="fixed inset-0 z-10" @click="notifOpen = false" />
          <AnimatePresence>
            <motion.div
              v-if="notifOpen"
              :initial="{ opacity: 0, y: -8, scale: 0.97 }"
              :animate="{ opacity: 1, y: 0, scale: 1 }"
              :exit="{ opacity: 0, y: -8, scale: 0.97 }"
              :transition="{ duration: reduce ? 0 : 0.22, ease: [0.2, 0.7, 0.2, 1] }"
              class="absolute top-14 right-0 z-20 origin-top-right w-[min(420px,calc(100vw-32px))] overflow-hidden rounded-[18px] bg-white pt-4 pb-2 shadow-[0_24px_48px_-12px_rgba(13,31,21,.25)]">
              <div class="flex items-center justify-between px-5 pb-3">
                <div class="flex items-center gap-2">
                  <h2 class="text-[17px] font-semibold">Notifikasi</h2>
                  <span v-if="unread" class="rounded-full bg-lime px-2 text-[11px] font-semibold text-dark">{{ unread }} baru</span>
                </div>
                <button class="text-xs font-semibold text-leaf" @click="markAll">Tandai semua dibaca</button>
              </div>
              <motion.div
                v-for="(n, i) in items"
                :key="n.id"
                :initial="{ opacity: 0, y: -6 }"
                :animate="{ opacity: 1, y: 0 }"
                :transition="{ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.05 + i * 0.04 }"
              >
              <RouterLink
                :to="n.to"
                class="flex gap-3 border-t border-line px-5 py-3.5"
                :class="n.unread && 'bg-bg'"
                @click="n.unread = false; notifOpen = false"
              >
                <span class="grid size-9 shrink-0 place-items-center rounded-full" :class="notifIcon[n.kind][0]">
                  <Icon :name="notifIcon[n.kind][1]" :size="16" />
                </span>
                <span class="flex-1">
                  <span class="block text-sm" :class="n.unread ? 'font-semibold' : 'font-medium'">{{ n.title }}</span>
                  <span class="block text-[13px] leading-[19px] text-muted">{{ n.body }}</span>
                  <span class="block text-xs text-faint">{{ n.time }}</span>
                </span>
                <span v-if="n.unread" class="mt-1.5 size-2 shrink-0 rounded-full bg-lime" />
              </RouterLink>
              </motion.div>
              <p class="border-t border-line px-5 pt-3 pb-1 text-center text-[13px] font-semibold text-leaf">Lihat semua notifikasi</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </header>

      <main ref="main" class="flex flex-1 flex-col gap-6 px-4 py-8 sm:px-10">
        <slot />
      </main>
    </div>
  </div>
</template>
