---
title: Agents de programmation
description: Comment fournir la documentation de PaperPic à Claude Code, Cursor, Copilot et aux autres agents, avec le skill, node_modules, llms.txt ou Context7.
---

# Agents de programmation

Quand un agent de programmation doit deviner comment fonctionne PaperPic, il écrit du code qui a l’air correct mais ne marche pas : un conteneur sans hauteur, une feuille de style oubliée, ou l’image d’origine envoyée à la place de l’image modifiée. Pour lui éviter de deviner, donnez-lui la documentation. Commencez par le skill, puis ajoutez l’une des autres options si l’agent a besoin de la documentation complète. Elles sont toutes en anglais, la langue que les agents comprennent le mieux.

## Le skill de l’agent {#skill}

Le skill explique à l’agent comment configurer PaperPic, comment réaliser les tâches courantes et à quels comportements s’attendre. L’agent ne le charge que lorsqu’une tâche concerne PaperPic. Installez-le dans votre projet :

```sh
npx skills add paperpic/paperpic
```

Il fonctionne avec Claude Code, Cursor, GitHub Copilot et tout autre agent compatible avec les skills.

## La documentation dans node_modules {#node-modules}

Chaque paquet inclut ces pages en Markdown, dans `dist/docs`, pour la version que vous avez installée :

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Les agents qui cherchent dans `node_modules` les y trouvent, même hors ligne. Pour que le vôtre les consulte, ajoutez aux instructions qu’il lit, comme `AGENTS.md` ou `CLAUDE.md`, une ligne qui indique le paquet installé :

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Le site publie aussi ses pages dans deux fichiers conçus pour les modèles de langage :

- [`llms.txt`](https://paperpic.dev/llms.txt) liste toutes les pages, chacune avec sa description et un lien vers sa version Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) regroupe toutes les pages dans un seul fichier.

Vous pouvez aussi lire n’importe quelle page en Markdown : ajoutez `.md` à son URL, par exemple `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) met cette documentation à la disposition des agents via son serveur MCP, avec des règles pour configurer PaperPic. Si votre agent utilise déjà Context7, demandez-lui de consulter la documentation de `/paperpic/paperpic`.
