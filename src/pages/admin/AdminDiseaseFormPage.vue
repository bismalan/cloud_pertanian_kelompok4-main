<script setup>
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '../../components/AppLayout.vue'
import DiseaseForm from '../../components/DiseaseForm.vue'
import { findDisease } from '../../data'

const route = useRoute()
const router = useRouter()
const existing = route.params.slug ? findDisease(route.params.slug) : null
const notFound = route.params.slug && !existing
const back = (query) => router.push({ path: '/admin/penyakit', query })
</script>

<template>
  <AppLayout admin active="admin-penyakit">
    <nav class="flex gap-2.5 text-[13px] font-medium text-faint" aria-label="Breadcrumb">
      <RouterLink to="/admin/penyakit" class="font-semibold text-leaf">Data Penyakit</RouterLink>/
      <span class="font-semibold text-ink" aria-current="page">{{ existing ? existing.name : 'Tambah penyakit' }}</span>
    </nav>

    <div v-if="notFound" class="card p-10 text-center">
      <p class="font-semibold">Penyakit tidak ditemukan.</p>
      <RouterLink to="/admin/penyakit" class="mt-2 inline-block text-sm font-semibold text-leaf">Kembali ke Data Penyakit</RouterLink>
    </div>

    <template v-else>
      <h1 class="text-3xl font-bold">{{ existing ? 'Edit penyakit' : 'Tambah penyakit' }}</h1>
      <DiseaseForm :slug="existing?.slug" @saved="(slug) => back({ saved: slug })" @cancel="back()" />
    </template>
  </AppLayout>
</template>
