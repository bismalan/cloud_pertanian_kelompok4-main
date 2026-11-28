<script setup>
// Disease hero + symptoms/treatment. Used by DiseaseDetailPage and the admin popup; the page adds its sidebar via #aside.
import LeafArt from './LeafArt.vue'

defineProps({ d: { type: Object, required: true }, headingId: String })
const severityClass = { Rendah: 'bg-lime-soft text-leaf', Sedang: 'bg-warn-soft text-warn', Tinggi: 'bg-danger-soft text-danger' }
</script>

<template>
  <section class="card flex flex-col gap-5 p-4 sm:gap-6 sm:p-5 md:flex-row md:items-center">
    <div class="h-40 w-full shrink-0 overflow-hidden rounded-[14px] md:w-60">
      <img v-if="d.image" :src="d.image" :alt="`Daun ${d.plant.toLowerCase()} dengan ${d.name}`" class="size-full object-cover" />
      <LeafArt v-else />
    </div>
    <div class="flex flex-col gap-2">
      <div class="flex flex-wrap gap-2 text-xs font-semibold">
        <span class="rounded-full bg-lime-soft px-2.5 py-0.5 text-leaf">{{ d.plant }}</span>
        <span class="rounded-full bg-lime-soft px-2.5 py-0.5 text-leaf">{{ d.type }}</span>
        <span class="rounded-full px-2.5 py-0.5" :class="severityClass[d.severity]">Tingkat bahaya: {{ d.severity }}</span>
      </div>
      <h1 :id="headingId" class="text-[28px] font-bold">{{ d.name }} ({{ d.alias }})</h1>
      <p class="text-sm text-muted italic">{{ d.latin }}</p>
      <p class="text-sm leading-[22px] text-muted">{{ d.about }}</p>
    </div>
  </section>

  <div class="grid flex-1 gap-5" :class="$slots.aside && 'xl:grid-cols-[1fr_320px]'">
    <article class="card grid gap-7 p-4 sm:p-6 md:grid-cols-2">
      <div class="flex flex-col gap-2">
        <h2 class="text-base font-semibold">Gejala</h2>
        <ul class="flex list-disc flex-col gap-1 pl-5 text-[13px] leading-[22px] text-muted">
          <li v-for="s in d.symptoms" :key="s">{{ s }}</li>
        </ul>
        <h2 class="mt-2 text-base font-semibold">Penyebab &amp; penyebaran</h2>
        <p class="text-[13px] leading-[22px] text-muted">{{ d.cause }}</p>
        <h2 class="mt-2 text-base font-semibold">Kondisi pemicu</h2>
        <div class="flex flex-wrap gap-2">
          <span v-for="t in d.triggers" :key="t" class="rounded-[10px] border border-line bg-bg px-3 py-1.5 text-[13px] font-medium">{{ t }}</span>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <h2 class="text-base font-semibold">Penanganan</h2>
        <ol class="flex list-decimal flex-col gap-1 pl-5 text-[13px] leading-[22px] text-muted">
          <li v-for="s in d.treatment" :key="s">{{ s }}</li>
        </ol>
        <h2 class="mt-2 text-base font-semibold">Pencegahan</h2>
        <ul class="flex list-disc flex-col gap-1 pl-5 text-[13px] leading-[22px] text-muted">
          <li v-for="s in d.prevention" :key="s">{{ s }}</li>
        </ul>
      </div>
    </article>

    <slot name="aside" />
  </div>
</template>
