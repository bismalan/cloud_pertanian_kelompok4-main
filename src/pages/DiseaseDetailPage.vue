<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '../components/AppLayout.vue'
import DiseaseDetails from '../components/DiseaseDetails.vue'
import LeafThumb from '../components/LeafThumb.vue'
import { findDisease } from '../data'

const route = useRoute()
const d = computed(() => findDisease(route.params.slug))
const similar = computed(() => (d.value?.similar || []).map(findDisease).filter(Boolean))
</script>

<template>
  <AppLayout active="penyakit">
    <div v-if="!d" class="card p-10 text-center">
      <p class="font-semibold">Penyakit tidak ditemukan.</p>
      <RouterLink to="/penyakit" class="mt-2 inline-block text-sm font-semibold text-leaf">Kembali ke Info Penyakit</RouterLink>
    </div>

    <template v-else>
      <nav class="flex gap-2.5 text-[13px] font-medium text-faint" aria-label="Breadcrumb">
        <RouterLink to="/penyakit" class="font-semibold text-leaf">Info Penyakit</RouterLink>/
        <span>{{ d.plant }}</span>/
        <span class="font-semibold text-ink" aria-current="page">{{ d.name }}</span>
      </nav>

      <DiseaseDetails :d="d">
        <template #aside>
          <aside class="flex flex-col gap-5">
            <section class="flex flex-col gap-2.5 rounded-[18px] bg-gradient-to-br from-dark to-dark-2 p-[22px]">
              <h2 class="text-lg font-bold text-white">Curiga tanamanmu terkena?</h2>
              <p class="text-[13px] leading-5 text-[#C4D4C8]">Foto daunnya dan biarkan AI memeriksa.</p>
              <RouterLink to="/deteksi" class="btn-lime !h-[42px] w-fit">Deteksi Sekarang</RouterLink>
            </section>
            <section v-if="similar.length" class="card flex flex-1 flex-col gap-3 p-5">
              <h2 class="text-base font-semibold">Penyakit serupa</h2>
              <RouterLink v-for="s in similar" :key="s.slug" :to="`/penyakit/${s.slug}`" class="flex items-center gap-3 rounded-xl bg-bg p-2.5">
                <LeafThumb :color="s.leaf" :bg="s.band" :size="40" />
                <span>
                  <span class="block text-sm font-semibold">{{ s.name }}</span>
                  <span class="block text-xs text-faint">{{ s.plant }}</span>
                </span>
              </RouterLink>
            </section>
          </aside>
        </template>
      </DiseaseDetails>
    </template>
  </AppLayout>
</template>
