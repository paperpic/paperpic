---
title: KI-Coding-Agenten
description: Wie Claude Code, Cursor, Copilot und andere Coding-Agenten die Doku von PaperPic bekommen, mit dem Skill, der Doku in node_modules, llms.txt oder Context7.
---

# KI-Coding-Agenten

Ein Coding-Agent, der rät, wie PaperPic funktioniert, schreibt Code, der richtig aussieht und scheitert: ein Container ohne Höhe, ein fehlendes Stylesheet oder das Originalbild statt des bearbeiteten im Upload. Gib ihm stattdessen die Doku. Beginne mit dem Skill und nimm einen weiteren Weg dazu, wenn der Agent die ganze Doku braucht. Alle sind auf Englisch, das Agenten am besten lesen.

## Der Agent-Skill {#skill}

Der Skill sagt dem Agenten, wie er PaperPic einrichtet, wie er die üblichen Aufgaben löst und mit welchem Verhalten er rechnen muss. Der Agent lädt ihn nur, wenn eine Aufgabe PaperPic betrifft. Installiere ihn in deinem Projekt:

```sh
npx skills add paperpic/paperpic
```

Er funktioniert mit Claude Code, Cursor, GitHub Copilot und den anderen Agenten, die Skills lesen.

## Die Doku in node_modules {#node-modules}

Jedes Paket liefert diese Seiten als Markdown in `dist/docs` mit, passend zur installierten Version:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Agenten, die in `node_modules` nachsehen, finden sie ohne Netz. Damit deiner dort sucht, ergänze die Anweisungen, die er liest, etwa `AGENTS.md` oder `CLAUDE.md`, um eine Zeile mit dem installierten Paket:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Die Website veröffentlicht ihre Seiten in zwei Dateien für Sprachmodelle:

- [`llms.txt`](https://paperpic.dev/llms.txt) listet jede Seite mit ihrer Beschreibung und einem Link zu ihrem Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) enthält alle Seiten in einer Datei.

Jede Seite gibt es auch als Markdown: Hänge `.md` an ihre Adresse an, etwa `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) liefert diese Doku über seinen MCP-Server an Agenten, zusammen mit Regeln zum Einrichten von PaperPic. Sobald dein Agent Context7 hat, bitte ihn, die Doku von `/paperpic/paperpic` zu verwenden.
