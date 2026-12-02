---
title: Agenti di programmazione
description: Come dare la documentazione di PaperPic a Claude Code, Cursor, Copilot e altri agenti, con la skill, la doc in node_modules, llms.txt o Context7.
---

# Agenti di programmazione

Un agente di programmazione che indovina come funziona PaperPic scrive codice che sembra giusto e non funziona: un contenitore senza altezza, il foglio di stile dimenticato, o l’immagine originale caricata al posto di quella modificata. Dagli invece la documentazione. Comincia dalla skill, e aggiungi un’altra via quando l’agente ha bisogno di tutta la documentazione. Sono tutte in inglese, la lingua che gli agenti leggono meglio.

## La skill dell’agente {#skill}

La skill spiega all’agente come configurare PaperPic, come svolgere i compiti comuni e quale comportamento prevedere. L’agente la carica solo quando un compito riguarda PaperPic. Installala nel tuo progetto:

```sh
npx skills add paperpic/paperpic
```

Funziona con Claude Code, Cursor, GitHub Copilot e gli altri agenti che leggono le skill.

## La documentazione in node_modules {#node-modules}

Ogni pacchetto include queste pagine in Markdown, in `dist/docs`, per la versione installata:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Gli agenti che guardano in `node_modules` le trovano senza rete. Per indirizzare lì il tuo, aggiungi una riga alle istruzioni che legge, come `AGENTS.md` o `CLAUDE.md`, con il pacchetto installato:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Il sito pubblica le sue pagine in due file pensati per i modelli linguistici:

- [`llms.txt`](https://paperpic.dev/llms.txt) elenca ogni pagina con la sua descrizione e un link al suo Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) raccoglie tutte le pagine in un solo file.

Ogni pagina è disponibile anche in Markdown: aggiungi `.md` al suo indirizzo, come `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) fornisce questa documentazione agli agenti tramite il suo server MCP, insieme a regole per configurare PaperPic. Quando il tuo agente ha Context7, chiedigli di usare la documentazione di `/paperpic/paperpic`.
