<script setup>
import { ref, reactive } from 'vue'
import { confirmDialog } from '../confirm'
import { useRouter } from 'vue-router'
import AppLayout from '../components/AppLayout.vue'
import { user } from '../data'

const router = useRouter()
const form = reactive({ name: user.name, email: user.email })
const prefs = reactive({ storePhotos: true, reminder: true })
const saved = ref(false)

// shortcut: changes live only in memory; send them to the cloud database API.
const save = () => {
  saved.value = true
  setTimeout(() => (saved.value = false), 2500)
}
const logout = () => router.push('/masuk')
const deleteAccount = async () => {
  const ok = await confirmDialog({ title: 'Hapus akun?', message: 'Semua riwayat dan foto akan dihapus permanen.', confirmText: 'Hapus akun' })
  if (ok) router.push('/')
}

const fields = [
  ['name', 'Nama lengkap', 'text', 'name'],
  ['email', 'Email', 'email', 'email'],
]
const toggles = [
  ['storePhotos', 'Simpan foto daun ke Cloud Storage', 'Foto bisa dilihat lagi di halaman riwayat.'],
  ['reminder', 'Pengingat periksa ulang', 'Email 7 hari setelah tanaman terdeteksi sakit.'],
]
</script>

<template>
  <AppLayout active="profil">
    <div>
      <h1 class="text-3xl font-bold">Profil &amp; Pengaturan</h1>
      <p class="mt-1 text-[15px] text-muted">Kelola data akun, preferensi, dan keamanan.</p>
    </div>

    <div class="grid flex-1 gap-5 xl:grid-cols-[320px_1fr]">
      <section class="card flex flex-col items-center gap-3.5 p-6">
        <span class="grid size-22 place-items-center rounded-full bg-lime text-3xl font-bold text-dark ring-6 ring-lime-soft">{{ user.initials }}</span>
        <div class="text-center">
          <p class="text-xl font-bold">{{ form.name }}</p>
          <p class="text-[13px] text-muted">{{ form.email }}</p>
        </div>
        <span class="rounded-full bg-lime-soft px-3 py-1 text-xs font-semibold text-leaf">Petani</span>
        <div class="flex w-full flex-col gap-2.5 border-t border-line pt-3.5 text-[13px]">
          <div class="flex justify-between"><span class="text-muted">Total deteksi</span><span class="font-semibold">24</span></div>
          <div class="flex justify-between"><span class="text-muted">Bergabung sejak</span><span class="font-semibold">{{ user.joined }}</span></div>
          <div class="flex justify-between"><span class="text-muted">Penyimpanan foto</span><span class="font-semibold">48 MB / 1 GB</span></div>
          <div class="h-1.5 rounded-full bg-lime-soft"><div class="h-full w-[5%] rounded-full bg-lime" /></div>
        </div>
        <button class="btn-danger mt-auto w-full" @click="logout">Keluar dari akun</button>
      </section>

      <div class="flex flex-col gap-4">
        <form class="card flex flex-col gap-4 p-6" @submit.prevent="save">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-[17px] font-semibold">Informasi akun</h2>
            <div class="flex items-center gap-3">
              <span v-if="saved" class="text-[13px] font-medium text-leaf" role="status">Tersimpan</span>
              <button class="btn-dark !h-[38px] !rounded-[10px] !px-4 !text-[13px]">Simpan perubahan</button>
            </div>
          </div>
          <div class="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
            <label v-for="[key, label, type, auto] in fields" :key="key" class="flex flex-col gap-1.5 text-[13px] font-medium">
              {{ label }}
              <input v-model="form[key]" :type="type" :autocomplete="auto" required class="input !h-11 !rounded-[10px] !text-sm" />
            </label>
          </div>
        </form>

        <section class="card flex flex-col px-6 pt-5 pb-2">
          <h2 class="text-[17px] font-semibold">Preferensi</h2>
          <label v-for="[key, title, desc] in toggles" :key="key" class="flex cursor-pointer items-center justify-between gap-4 border-b border-line py-3.5 last:border-0">
            <span>
              <span class="block text-sm font-medium">{{ title }}</span>
              <span class="block text-xs text-faint">{{ desc }}</span>
            </span>
            <input v-model="prefs[key]" type="checkbox" role="switch" class="peer sr-only" />
            <span class="flex h-6 w-[42px] shrink-0 items-center rounded-full bg-field p-[3px] transition peer-checked:justify-end peer-checked:bg-lime peer-focus-visible:outline-3 peer-focus-visible:outline-lime">
              <span class="size-[18px] rounded-full bg-white" />
            </span>
          </label>
        </section>

        <section class="card flex flex-col px-6 pt-5 pb-2">
          <h2 class="text-[17px] font-semibold">Keamanan</h2>
          <div class="flex items-center justify-between gap-4 border-b border-line py-3.5">
            <span>
              <span class="block text-sm font-medium">Kata sandi</span>
              <span class="block text-xs text-faint">Terakhir diubah 2 bulan lalu</span>
            </span>
            <RouterLink to="/lupa-sandi" class="btn-ghost !h-9 !rounded-[10px] !px-3.5 !text-[13px]">Ubah</RouterLink>
          </div>
          <div class="flex items-center justify-between gap-4 py-3.5">
            <span>
              <span class="block text-sm font-medium text-danger">Hapus akun</span>
              <span class="block text-xs text-faint">Semua riwayat dan foto akan dihapus permanen.</span>
            </span>
            <button class="btn-danger !h-9 !rounded-[10px] !px-3.5 !text-[13px]" @click="deleteAccount">Hapus</button>
          </div>
        </section>
      </div>
    </div>
  </AppLayout>
</template>
