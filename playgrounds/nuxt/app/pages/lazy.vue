<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

defineProps<{ sample: { alt: string, src: string } }>()
const emit = defineEmits<{ apply: [image: ExportedImage] }>()
</script>

<template>
  <!-- The same component, whose code loads only when it renders -->
  <LazyPaperPic :src="sample.src" :alt="sample.alt" download @apply="emit('apply', $event)" />
</template>
