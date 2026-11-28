<script setup>
import Logo from './Logo.vue'
import LeafThumb from './LeafThumb.vue'
defineProps({ pitch: String, sub: String, title: String, lead: String })
</script>

<template>
  <div class="flex min-h-screen">
    <section class="hidden w-[620px] shrink-0 flex-col justify-between bg-gradient-to-br from-dark via-[#173A22] to-dark-2 p-14 lg:flex">
      <Logo light />
      <div v-reveal="150" class="flex flex-col gap-5">
        <h1 class="max-w-[480px] text-[40px] leading-[50px] font-bold text-white">{{ pitch }}</h1>
        <p class="max-w-[460px] text-base leading-[26px] text-[#C4D4C8]">{{ sub }}</p>
        <div class="flex w-fit items-center gap-3.5 rounded-[18px] border border-white/15 bg-white/10 p-4">
          <LeafThumb color="#5F9E33" :size="56" />
          <div>
            <p class="text-[15px] font-semibold text-white">Tomat · Early Blight</p>
            <p class="text-[13px] text-sage">Confidence 94% · 3 detik</p>
          </div>
          <span class="rounded-full bg-lime px-2.5 py-0.5 text-xs font-semibold text-dark">Selesai</span>
        </div>
      </div>
      <p class="text-[13px] text-sage">Kelompok 4 · Teknologi Pertanian</p>
    </section>

    <section class="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div v-reveal class="w-full max-w-[420px]">
        <div class="mb-8 lg:hidden"><Logo /></div>
        <h2 class="text-[32px] font-bold">{{ title }}</h2>
        <p class="mt-1.5 mb-6 text-[15px] text-muted">{{ lead }}</p>
        <slot />
      </div>
    </section>
  </div>
</template>
