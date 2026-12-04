<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

defineProps<{ sample: { alt: string, src: string } }>()
const emit = defineEmits<{ apply: [image: ExportedImage] }>()
</script>

<template>
  <!-- Auto-imported by @paperpic/nuxt, with its stylesheet -->
  <PaperPic :src="sample.src" :alt="sample.alt" download @apply="emit('apply', $event)" />
</template>
