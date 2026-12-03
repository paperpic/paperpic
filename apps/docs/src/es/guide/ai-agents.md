---
title: Agentes de programación
description: Cómo dar la documentación de PaperPic a Claude Code, Cursor, Copilot y otros agentes de programación con la skill, node_modules, llms.txt o Context7.
---

# Agentes de programación

Cuando un agente de programación tiene que adivinar cómo funciona PaperPic, escribe código que parece correcto pero no funciona: un contenedor sin altura, una hoja de estilos que falta o la imagen original subida en lugar de la editada. Para que no tenga que adivinar, dale la documentación. Empieza por la skill y, si el agente necesita la documentación completa, añade alguna de las otras opciones. Todas están en inglés, el idioma que mejor entienden los agentes.

## La skill del agente {#skill}

La skill le explica al agente cómo configurar PaperPic, cómo resolver las tareas habituales y qué comportamientos debe tener en cuenta. El agente solo la carga cuando una tarea tiene que ver con PaperPic. Instálala en tu proyecto:

```sh
npx skills add paperpic/paperpic
```

Funciona con Claude Code, Cursor, GitHub Copilot y cualquier otro agente compatible con skills.

## La documentación en node_modules {#node-modules}

Cada paquete incluye estas páginas en Markdown, en `dist/docs`, y corresponden a la versión que tienes instalada:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Los agentes que buscan en `node_modules` las encuentran ahí, incluso sin conexión. Para que tu agente las consulte, añade una línea con el paquete que hayas instalado a las instrucciones que lee, como `AGENTS.md` o `CLAUDE.md`:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

El sitio también publica sus páginas en dos archivos pensados para modelos de lenguaje:

- [`llms.txt`](https://paperpic.dev/llms.txt) enumera todas las páginas, cada una con su descripción y un enlace a su versión en Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) reúne todas las páginas en un único archivo.

También puedes leer cualquier página en Markdown: añade `.md` a su URL, por ejemplo `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) ofrece esta documentación a los agentes a través de su servidor MCP, junto con unas reglas para configurar PaperPic. Si tu agente ya usa Context7, pídele que consulte la documentación de `/paperpic/paperpic`.
