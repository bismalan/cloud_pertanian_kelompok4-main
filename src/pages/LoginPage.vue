<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'

const router = useRouter()
const email = ref('')
const password = ref('')
const remember = ref(true)
const show = ref(false)

// shortcut: no real auth yet, any input goes to the dashboard; wire to the cloud auth API later.
const submit = () => router.push('/dashboard')
</script>

<template>
  <AuthLayout
    pitch="Diagnosis awal tanaman, langsung dari foto daun."
    sub="Masuk untuk mengunggah foto, melihat hasil analisis AI, dan menyimpan riwayat pemeriksaan tanamanmu."
    title="Masuk ke akun"
    lead="Selamat datang kembali. Masukkan email dan kata sandi."
  >
    <form class="flex flex-col gap-[18px]" @submit.prevent="submit">
      <label class="flex flex-col gap-2 text-sm font-medium">
        Email
        <input v-model="email" type="email" required autocomplete="email" class="input" placeholder="nama@email.com" />
      </label>
      <label class="flex flex-col gap-2 text-sm font-medium">
        Kata sandi
        <span class="relative">
          <input v-model="password" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="input pr-24" placeholder="••••••••" />
          <button type="button" class="absolute top-1/2 right-4 -translate-y-1/2 text-[13px] font-semibold text-leaf" @click="show = !show">
            {{ show ? 'Sembunyikan' : 'Tampilkan' }}
          </button>
        </span>
      </label>
      <div class="flex items-center justify-between text-sm">
        <label class="flex cursor-pointer items-center gap-2">
          <input v-model="remember" type="checkbox" class="size-[18px] accent-dark" />
          Ingat saya
        </label>
        <RouterLink to="/lupa-sandi" class="font-semibold text-leaf">Lupa kata sandi?</RouterLink>
      </div>
      <button class="btn-dark !h-[52px] w-full !text-base">Masuk</button>
      <div class="flex items-center gap-3 text-[13px] text-faint"><span class="h-px flex-1 bg-line" />atau<span class="h-px flex-1 bg-line" /></div>
      <button type="button" class="btn-ghost !h-[52px] w-full !text-[15px]" @click="submit">Lanjutkan dengan Google</button>
      <p class="text-center text-sm text-muted">Belum punya akun? <RouterLink to="/daftar" class="font-semibold text-leaf">Daftar</RouterLink></p>
    </form>
  </AuthLayout>
</template>
