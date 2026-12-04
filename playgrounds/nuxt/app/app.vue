<template>
  <div class="layout">
    <p class="notice">
      <strong>Development only.</strong>
      Runs the built packages through <code>@paperpic/nuxt</code>, with server-side rendering. It is not published or
      deployed. The public demo is at <a href="https://paperpic.dev/playground">paperpic.dev/playground</a>.
    </p>
    <nav class="nav">
      <NuxtLink to="/">
        PaperPic
      </NuxtLink>
      <NuxtLink to="/lazy">
        LazyPaperPic
      </NuxtLink>
    </nav>
    <NuxtPage />
  </div>
</template>

<style>
:root {
  color-scheme: light dark;
  font-family: system-ui, sans-serif;
}

body {
  margin: 0;
}

.layout {
  display: grid;
  gap: 0.75rem;
  max-width: 64rem;
  margin: 0 auto;
  padding: 1rem;
}

.notice {
  margin: 0;
}

.nav {
  display: flex;
  gap: 1rem;
}

label {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.nav .router-link-exact-active {
  font-weight: 600;
}

.stage {
  height: min(70vh, 40rem);
}
</style>
