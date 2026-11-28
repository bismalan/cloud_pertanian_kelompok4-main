<script setup>
// Disease/condition info + recommendations for one detection. Used by ResultPage and the admin detail popup.
import { computed } from 'vue'
import Icon from './Icon.vue'
import { findDisease, healthyInfo } from '../data'

// @more: when given, "Baca selengkapnya" calls it (admin popup) instead of navigating to the disease page.
const props = defineProps({ d: { type: Object, required: true }, onMore: Function })
const disease = computed(() => (props.d.healthy ? null : findDisease(props.d.slug)))
// A sick detection whose disease was deleted (admin) has no info left: show a notice, never the healthy tips.
const content = computed(() => disease.value || (props.d.healthy ? healthyInfo : null))
</script>

<template>
  <div v-if="!content" class="card self-start p-6 text-sm text-muted">
    Informasi untuk <strong class="text-ink">{{ d.result }}</strong> sudah tidak tersedia di basis pengetahuan.
  </div>
  <div v-else class="flex flex-col gap-5">
    <!-- Informasi penyakit / kondisi tanaman -->
    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="grid size-9 place-items-center rounded-[10px] bg-lime-soft text-leaf"><Icon name="book" :size="18" /></span>
        <h2 class="text-lg font-semibold">{{ d.healthy ? 'Kondisi Tanaman' : 'Informasi Penyakit' }}</h2>
        <button v-if="disease && onMore" type="button" class="ml-auto cursor-pointer text-[13px] font-semibold whitespace-nowrap text-leaf" aria-haspopup="dialog" @click="onMore(disease, $event)">Baca selengkapnya</button>
        <RouterLink v-else-if="disease" :to="`/penyakit/${disease.slug}`" class="ml-auto text-[13px] font-semibold whitespace-nowrap text-leaf">Baca selengkapnya</RouterLink>
      </div>
      <div class="grid gap-4 md:grid-cols-3">
        <div v-for="[title, text] in content.info" :key="title" class="rounded-[14px] bg-bg p-4">
          <p class="text-[11px] font-semibold tracking-[.08em] text-leaf uppercase">{{ title }}</p>
          <p class="mt-1.5 text-[13px] leading-[21px]">{{ text }}</p>
        </div>
      </div>
    </section>

    <!-- Rekomendasi -->
    <section class="card flex flex-1 flex-col gap-4 p-4 sm:p-6">
      <div class="flex items-center gap-2.5">
        <span class="grid size-9 place-items-center rounded-[10px] bg-lime text-dark"><Icon name="bulb" :size="18" /></span>
        <h2 class="text-lg font-semibold">{{ d.healthy ? 'Perawatan Rutin' : 'Rekomendasi' }}</h2>
      </div>
      <div class="grid gap-6 md:grid-cols-2">
        <div>
          <h3 class="text-[15px] font-semibold">{{ d.healthy ? 'Jaga kondisi' : 'Penanganan awal' }}</h3>
          <ol class="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-[13px] leading-[22px] text-muted">
            <li v-for="t in content.treatment" :key="t">{{ t }}</li>
          </ol>
        </div>
        <div>
          <h3 class="text-[15px] font-semibold">{{ d.healthy ? 'Waspadai' : 'Pencegahan' }}</h3>
          <ul class="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[13px] leading-[22px] text-muted">
            <li v-for="t in content.prevention" :key="t">{{ t }}</li>
          </ul>
        </div>
      </div>
      <p class="mt-auto rounded-xl px-3.5 py-2.5 text-[13px] leading-5" :class="d.healthy ? 'bg-lime-soft text-leaf' : 'bg-[#FFF7E6] text-[#7A5A12]'">
        {{ d.healthy ? 'Tanaman terlihat sehat. Lanjutkan perawatan rutin dan periksa kembali bila muncul gejala baru.' : 'Hasil ini identifikasi awal. Untuk serangan berat, konsultasikan dengan penyuluh pertanian setempat.' }}
      </p>
    </section>
  </div>
</template>
