---
title: Agenti di programmazione
description: Come dare la documentazione di PaperPic a Claude Code, Cursor, Copilot e altri agenti, con la skill, node_modules, llms.txt o Context7.
---

# Agenti di programmazione

Quando un agente di programmazione deve indovinare come funziona PaperPic, scrive codice che sembra corretto ma non funziona: un contenitore senza altezza, un foglio di stile mancante o l’immagine originale caricata al posto di quella modificata. Per non farlo andare a tentativi, dagli la documentazione. Parti dalla skill e, se all’agente serve la documentazione completa, aggiungi una delle altre opzioni. Sono tutte in inglese, la lingua che gli agenti capiscono meglio.

## La skill dell’agente {#skill}

La skill spiega all’agente come configurare PaperPic, come svolgere le operazioni più comuni e di quali comportamenti tenere conto. L’agente la carica solo quando un’attività riguarda PaperPic. Installala nel tuo progetto:

```sh
npx skills add paperpic/paperpic
```

Funziona con Claude Code, Cursor, GitHub Copilot e qualsiasi altro agente che supporti le skill.

## La documentazione in node_modules {#node-modules}

Ogni pacchetto include queste pagine in Markdown, in `dist/docs`, relative alla versione che hai installato:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Gli agenti che cercano in `node_modules` le trovano lì, anche offline. Perché il tuo le consulti, aggiungi alle istruzioni che legge, come `AGENTS.md` o `CLAUDE.md`, una riga che indica il pacchetto installato:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Il sito pubblica le sue pagine anche in due file pensati per i modelli linguistici:

- [`llms.txt`](https://paperpic.dev/llms.txt) elenca tutte le pagine, ciascuna con la sua descrizione e un link alla versione in Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) raccoglie tutte le pagine in un unico file.

Puoi leggere qualsiasi pagina anche in Markdown: aggiungi `.md` al suo URL, per esempio `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) mette questa documentazione a disposizione degli agenti tramite il suo server MCP, insieme a regole per configurare PaperPic. Se il tuo agente usa già Context7, chiedigli di consultare la documentazione di `/paperpic/paperpic`.
