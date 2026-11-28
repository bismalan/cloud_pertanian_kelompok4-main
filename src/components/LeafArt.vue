<script setup>
// The illustrated leaf used across the design. `spots` draws disease spots, `scan` animates the AI scan beam.
defineProps({ spots: { type: Boolean, default: true }, scan: Boolean, dim: Boolean, ring: Boolean })
</script>

<template>
  <div class="relative size-full overflow-hidden bg-[#D7E8BF]">
    <svg viewBox="0 0 200 150" class="size-full" preserveAspectRatio="xMidYMid meet" :class="dim && 'opacity-35 blur-[1.5px]'" aria-hidden="true">
      <path d="M30 125C40 60 95 20 175 22c-4 70-55 112-145 103Z" fill="#5F9E33" />
      <path d="M30 125C80 85 120 60 165 30" stroke="#3D7322" stroke-width="3" fill="none" />
      <g v-if="spots">
        <circle cx="95" cy="70" r="14" fill="#C9A43B" opacity=".6" />
        <circle cx="72" cy="95" r="11" fill="#C9A43B" opacity=".6" />
        <circle cx="95" cy="70" r="9" fill="#8A5A1C" />
        <circle cx="120" cy="52" r="6" fill="#8A5A1C" />
        <circle cx="72" cy="95" r="7" fill="#8A5A1C" />
        <circle v-if="ring" cx="95" cy="70" r="18" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3" />
      </g>
    </svg>
    <div v-if="scan" class="scan-beam absolute inset-x-0 top-0 h-full">
      <div class="h-[3px] bg-lime shadow-[0_0_18px_4px_rgba(140,198,63,.7)]" />
    </div>
    <slot />
  </div>
</template>
