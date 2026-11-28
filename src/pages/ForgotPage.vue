<script setup>
import { ref } from 'vue'
import AuthLayout from '../components/AuthLayout.vue'
import Icon from '../components/Icon.vue'

const email = ref('')
const sent = ref('')
// shortcut: no email is actually sent; call the cloud password-reset endpoint here.
const submit = () => (sent.value = email.value)
</script>

<template>
  <AuthLayout
    pitch="Tenang, riwayatmu tetap aman."
    sub="Semua hasil deteksi tersimpan di cloud. Atur ulang kata sandi, lalu masuk seperti biasa."
    title="Lupa kata sandi"
    lead="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru."
  >
    <form class="flex flex-col gap-[18px]" @submit.prevent="submit">
      <label class="flex flex-col gap-2 text-sm font-medium">
        Email
        <input v-model="email" type="email" required autocomplete="email" class="input" placeholder="nama@email.com" />
      </label>
      <button class="btn-dark !h-[52px] w-full !text-base">Kirim tautan reset</button>
      <div v-if="sent" class="flex gap-3 rounded-xl border border-lime-border bg-lime-soft p-3.5" role="status">
        <span class="grid size-6 shrink-0 place-items-center rounded-full bg-leaf text-white"><Icon name="check" :size="14" /></span>
        <p class="text-[13px] leading-5 text-leaf">Tautan terkirim ke {{ sent }}. Cek kotak masuk atau folder spam. Tautan berlaku 30 menit.</p>
      </div>
      <RouterLink to="/masuk" class="flex items-center justify-center gap-2 text-sm font-semibold text-leaf">
        <Icon name="back" :size="16" /> Kembali ke halaman Masuk
      </RouterLink>
    </form>
  </AuthLayout>
</template>
