<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'
import { onBeforeUnmount, ref } from 'vue'

const samples = [
  { src: '/samples/receipt.jpg', name: 'Receipt', alt: 'Sample receipt' },
  { src: '/samples/receipt-cut-corner.jpg', name: 'Receipt with a cut-off corner', alt: 'Sample receipt with one corner outside the photo' },
]

const sample = ref(samples[0]!)
const result = ref<{ text: string, url: string }>()

function showResult({ blob, width, height, type }: ExportedImage) {
  if (result.value) {
    URL.revokeObjectURL(result.value.url)
  }
  result.value = {
    text: `Applied: ${width}×${height}, ${Math.round(blob.size / 1024)} KB, ${type}.`,
    url: URL.createObjectURL(blob),
  }
}

onBeforeUnmount(() => {
  if (result.value) {
    URL.revokeObjectURL(result.value.url)
  }
})
</script>

<template>
  <label>
    <code>src</code>
    <select v-model="sample" name="sample">
      <option v-for="option in samples" :key="option.src" :value="option">
        {{ option.name }}
      </option>
    </select>
  </label>
  <p>The sample images are AI-generated. They show no real purchase.</p>

  <!-- Auto-imported by @paperpic/nuxt, with its stylesheet -->
  <PaperPic class="stage" :src="sample.src" :alt="sample.alt" download @apply="showResult" />

  <p class="result" role="status">
    <template v-if="result">
      {{ result.text }}
      <a :href="result.url" download="paperpic-result">Download</a>
    </template>
  </p>
</template>
