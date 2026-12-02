---
title: Agents de programmation
description: Comment donner la doc de PaperPic à Claude Code, Cursor, Copilot et aux autres agents, avec le skill, la doc dans node_modules, llms.txt ou Context7.
---

# Agents de programmation

Un agent de programmation qui devine le fonctionnement de PaperPic écrit du code qui semble juste et échoue : un conteneur sans hauteur, une feuille de style oubliée, ou l’image d’origine envoyée au lieu de l’image modifiée. Donnez-lui plutôt la doc. Commencez par le skill, et ajoutez une autre voie quand l’agent a besoin de toute la doc. Toutes sont en anglais, la langue que les agents lisent le mieux.

## Le skill de l’agent {#skill}

Le skill explique à l’agent comment configurer PaperPic, comment faire les tâches courantes et à quel comportement s’attendre. L’agent ne le charge que lorsqu’une tâche touche PaperPic. Installez-le dans votre projet :

```sh
npx skills add paperpic/paperpic
```

Il fonctionne avec Claude Code, Cursor, GitHub Copilot et les autres agents qui lisent les skills.

## La doc dans node_modules {#node-modules}

Chaque paquet fournit ces pages en Markdown, dans `dist/docs`, pour la version installée :

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Les agents qui regardent dans `node_modules` les trouvent sans réseau. Pour y diriger le vôtre, ajoutez une ligne aux instructions qu’il lit, comme `AGENTS.md` ou `CLAUDE.md`, avec le paquet installé :

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Le site publie ses pages dans deux fichiers pensés pour les modèles de langage :

- [`llms.txt`](https://paperpic.dev/llms.txt) liste chaque page avec sa description et un lien vers son Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) réunit toutes les pages dans un seul fichier.

Chaque page existe aussi en Markdown : ajoutez `.md` à son adresse, comme `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) sert cette doc aux agents par son serveur MCP, avec des règles pour configurer PaperPic. Une fois que votre agent a Context7, demandez-lui d’utiliser la doc de `/paperpic/paperpic`.
