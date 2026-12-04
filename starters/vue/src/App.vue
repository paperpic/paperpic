<script setup lang="ts">
import type { ExportedImage } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'
import { ref } from 'vue'

const src = ref<string | File>('/receipt.jpg')
const alt = ref('A receipt')
const result = ref('')

// A photo the user picks replaces the sample
function choose(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    src.value = file
    alt.value = file.name
  }
}

// The edited image, ready to send to your server
function onApply({ blob }: ExportedImage) {
  result.value = `Edited image: ${blob.type}, ${Math.round(blob.size / 1024)} KB`
}
</script>

<template>
  <main>
    <h1>PaperPic</h1>
    <p>Press Edit to straighten, crop and clean up the receipt, or choose a photo of your own.</p>
    <input type="file" accept="image/*" @change="choose">
    <div class="viewer">
      <PaperPic :src="src" :alt="alt" @apply="onApply" />
    </div>
    <output>{{ result }}</output>
  </main>
</template>
