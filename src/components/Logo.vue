<script setup>
import Icon from './Icon.vue'
defineProps({ light: Boolean, to: { type: String, default: '/' } })
</script>

<template>
  <RouterLink :to="to" class="flex items-center gap-2.5 text-lg font-bold" :class="light ? 'text-white' : 'text-ink'">
    <span class="grid size-9 place-items-center rounded-[10px]" :class="light ? 'bg-lime text-dark' : 'bg-dark text-lime'">
      <Icon name="leaf" :size="18" />
    </span>
    PlantCare AI
  </RouterLink>
</template>
