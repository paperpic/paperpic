<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'
import { renderHeader } from 'playground-shared/page'
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

const samples = [
  { src: '/samples/receipt.jpg', name: 'Receipt', alt: 'Sample receipt' },
  { src: '/samples/receipt-cut-corner.jpg', name: 'Receipt with a cut-off corner', alt: 'Sample receipt with one corner outside the photo' },
]

const sample = ref(samples[0]!)
const result = ref<{ text: string, url: string }>()
const header = useTemplateRef('header')

function showResult({ blob, width, height, type }: ExportedImage) {
  if (result.value) {
    URL.revokeObjectURL(result.value.url)
  }
  result.value = {
    text: `Applied: ${width}×${height}, ${Math.round(blob.size / 1024)} KB, ${type}.`,
    url: URL.createObjectURL(blob),
  }
}

// The header of the other playgrounds builds its theme button with the DOM, so it joins the page in the browser
onMounted(() => header.value?.append(renderHeader('Nuxt playground')))

onBeforeUnmount(() => {
  if (result.value) {
    URL.revokeObjectURL(result.value.url)
  }
})
</script>

<template>
  <div class="layout">
    <div ref="header" />
    <p class="notice">
      <strong>Development only.</strong>
      Runs the built packages through <code>@paperpic/nuxt</code>, with server-side rendering. It is not published or
      deployed. The public demo is at <a class="notice-link" href="https://paperpic.dev/playground">paperpic.dev/playground</a>.
    </p>

    <div class="workspace">
      <aside class="panel" aria-labelledby="panel-heading">
        <div class="panel-header">
          <h2 id="panel-heading" class="panel-heading">
            Options
          </h2>
        </div>

        <fieldset class="group">
          <legend class="group-heading">
            Image
          </legend>
          <label class="field">
            <code>src</code>
            <select v-model="sample" class="select" name="sample">
              <option v-for="option in samples" :key="option.src" :value="option">
                {{ option.name }}
              </option>
            </select>
          </label>
          <p class="hint">
            The sample images are AI-generated. They show no real purchase.
          </p>
        </fieldset>

        <fieldset class="group">
          <legend class="group-heading">
            Component
          </legend>
          <div class="chips">
            <NuxtLink class="chip" to="/">
              &lt;PaperPic&gt;
            </NuxtLink>
            <NuxtLink class="chip" to="/lazy">
              &lt;LazyPaperPic&gt;
            </NuxtLink>
          </div>
          <p class="hint">
            <code>&lt;LazyPaperPic&gt;</code> loads the code of the viewer only when it renders.
          </p>
        </fieldset>

        <p class="hint result" role="status">
          <template v-if="result">
            {{ result.text }}
            <a class="link" :href="result.url" download="paperpic-result">Download</a>
          </template>
        </p>
      </aside>

      <main class="stage">
        <NuxtPage :sample="sample" @apply="showResult" />
      </main>
    </div>
  </div>
</template>

<style>
/* The chips of the other playgrounds hold a checkbox. Here each one is the link to the page of a component */
a.chip {
  padding-inline-start: 0.5rem;
  color: inherit;
  text-decoration: none;
}

a.chip.router-link-exact-active {
  border-color: var(--color-link);
  color: var(--color-link);
}
</style>
