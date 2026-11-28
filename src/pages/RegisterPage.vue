<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '../components/AuthLayout.vue'

const router = useRouter()
const form = ref({ name: '', email: '', password: '', confirm: '', agree: false })
const show = ref(false)
const mismatch = computed(() => form.value.confirm && form.value.confirm !== form.value.password)

// shortcut: no real sign-up yet; wire to the cloud auth API later.
const submit = () => {
  if (mismatch.value) return
  router.push('/dashboard')
}
</script>

<template>
  <AuthLayout
    pitch="Diagnosis awal tanaman, langsung dari foto daun."
    sub="Daftar sekali, lalu semua hasil deteksi tersimpan otomatis di cloud dan bisa dibuka dari perangkat mana pun."
    title="Buat akun baru"
    lead="Daftar gratis untuk menyimpan riwayat deteksi tanamanmu."
  >
    <form class="flex flex-col gap-[18px]" @submit.prevent="submit">
      <label class="flex flex-col gap-2 text-sm font-medium">
        Nama lengkap
        <input v-model="form.name" required autocomplete="name" class="input" placeholder="Contoh: Budi Santoso" />
      </label>
      <label class="flex flex-col gap-2 text-sm font-medium">
        Email
        <input v-model="form.email" type="email" required autocomplete="email" class="input" placeholder="nama@email.com" />
      </label>
      <label class="flex flex-col gap-2 text-sm font-medium">
        Kata sandi
        <span class="relative">
          <input v-model="form.password" :type="show ? 'text' : 'password'" required minlength="8" autocomplete="new-password" class="input pr-24" placeholder="Minimal 8 karakter" />
          <button type="button" class="absolute top-1/2 right-4 -translate-y-1/2 text-[13px] font-semibold text-leaf" @click="show = !show">
            {{ show ? 'Sembunyikan' : 'Tampilkan' }}
          </button>
        </span>
      </label>
      <label class="flex flex-col gap-2 text-sm font-medium">
        Konfirmasi kata sandi
        <input v-model="form.confirm" :type="show ? 'text' : 'password'" required autocomplete="new-password" class="input" :class="mismatch && '!border-danger'" placeholder="Ulangi kata sandi" />
        <span v-if="mismatch" class="text-[13px] font-normal text-danger">Kata sandi tidak sama.</span>
      </label>
      <label class="flex cursor-pointer items-center gap-2 text-sm">
        <input v-model="form.agree" type="checkbox" required class="size-[18px] accent-dark" />
        Saya setuju dengan syarat &amp; kebijakan privasi
      </label>
      <button class="btn-dark !h-[52px] w-full !text-base">Daftar</button>
      <div class="flex items-center gap-3 text-[13px] text-faint"><span class="h-px flex-1 bg-line" />atau<span class="h-px flex-1 bg-line" /></div>
      <button type="button" class="btn-ghost !h-[52px] w-full !text-[15px]" @click="router.push('/dashboard')">Lanjutkan dengan Google</button>
      <p class="text-center text-sm text-muted">Sudah punya akun? <RouterLink to="/masuk" class="font-semibold text-leaf">Masuk</RouterLink></p>
    </form>
  </AuthLayout>
</template>
