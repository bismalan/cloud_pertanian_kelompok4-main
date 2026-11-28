<script setup>
import Icon from './Icon.vue'
defineProps({ color: { type: String, default: '#5F9E33' }, bg: { type: String, default: '#D7E8BF' }, size: { type: Number, default: 46 } })
</script>

<template>
  <span class="grid shrink-0 place-items-center rounded-xl" :style="{ width: size + 'px', height: size + 'px', background: bg, color }">
    <Icon name="leaf" :size="Math.round(size / 2)" />
  </span>
</template>
