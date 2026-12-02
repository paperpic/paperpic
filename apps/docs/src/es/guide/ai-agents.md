---
title: Agentes de programación
description: Cómo dar la doc de PaperPic a Claude Code, Cursor, Copilot y otros agentes de programación, con la skill, la doc en node_modules, llms.txt o Context7.
---

# Agentes de programación

Un agente de programación que adivina cómo funciona PaperPic escribe código que parece correcto y falla: un contenedor sin altura, la hoja de estilos olvidada, o la imagen original subida en lugar de la editada. Dale la doc en su lugar. Empieza por la skill, y añade otra vía cuando el agente necesite la doc completa. Todas están en inglés, que es lo que mejor leen los agentes.

## La skill del agente {#skill}

La skill le explica al agente cómo configurar PaperPic, cómo hacer las tareas habituales y qué comportamiento debe tener en cuenta. El agente la carga solo cuando una tarea toca PaperPic. Instálala en tu proyecto:

```sh
npx skills add paperpic/paperpic
```

Funciona con Claude Code, Cursor, GitHub Copilot y los demás agentes que leen skills.

## La doc en node_modules {#node-modules}

Cada paquete incluye estas páginas en Markdown, en `dist/docs`, para la versión que instalaste:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Los agentes que buscan en `node_modules` las encuentran sin red. Para que el tuyo vaya ahí, añade una línea a las instrucciones que lee, como `AGENTS.md` o `CLAUDE.md`, con el paquete que instalaste:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

El sitio publica sus páginas en dos archivos pensados para modelos de lenguaje:

- [`llms.txt`](https://paperpic.dev/llms.txt) lista cada página con su descripción y un enlace a su Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) reúne todas las páginas en un archivo.

Cada página también está disponible en Markdown: añade `.md` a su dirección, como `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) sirve esta doc a los agentes a través de su servidor MCP, junto con reglas para configurar PaperPic. Cuando tu agente tenga Context7, pídele que use la doc de `/paperpic/paperpic`.
