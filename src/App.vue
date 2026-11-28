<script setup>
import { VueLenis } from 'lenis/vue'
import 'lenis/dist/lenis.css'
import ConfirmDialog from './components/ConfirmDialog.vue'
</script>

<template>
  <!-- anchors: smooth-scrolls #hash links and honours scroll-margin-top; Lenis turns itself off for prefers-reduced-motion -->
  <VueLenis root :options="{ anchors: true, stopInertiaOnNavigate: true }" />
  <RouterView />
  <ConfirmDialog />
</template>
