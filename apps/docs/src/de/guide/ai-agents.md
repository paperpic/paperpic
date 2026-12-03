---
title: KI-Coding-Agenten
description: Wie du Claude Code, Cursor, Copilot und anderen Coding-Agenten die Dokumentation von PaperPic gibst, mit dem Skill, node_modules, llms.txt oder Context7.
---

# KI-Coding-Agenten

Wenn ein Coding-Agent raten muss, wie PaperPic funktioniert, schreibt er Code, der richtig aussieht, aber nicht funktioniert: ein Container ohne Höhe, ein fehlendes Stylesheet oder das Originalbild, das statt des bearbeiteten hochgeladen wird. Gib ihm die Dokumentation, damit er nicht raten muss. Fang mit dem Skill an und nimm eine der anderen Möglichkeiten dazu, wenn der Agent die vollständige Dokumentation braucht. Alle sind auf Englisch, der Sprache, die Agenten am besten verstehen.

## Der Agent-Skill {#skill}

Der Skill erklärt dem Agenten, wie er PaperPic einrichtet, wie er die üblichen Aufgaben erledigt und mit welchem Verhalten er rechnen muss. Der Agent lädt ihn nur, wenn eine Aufgabe PaperPic betrifft. Installiere ihn in deinem Projekt:

```sh
npx skills add paperpic/paperpic
```

Er funktioniert mit Claude Code, Cursor, GitHub Copilot und jedem anderen Agenten, der Skills unterstützt.

## Die Dokumentation in node_modules {#node-modules}

Jedes Paket enthält diese Seiten als Markdown in `dist/docs`, passend zur installierten Version:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Agenten, die in `node_modules` suchen, finden sie dort, auch offline. Damit deiner dort nachsieht, ergänze die Anweisungen, die er liest, etwa `AGENTS.md` oder `CLAUDE.md`, um eine Zeile mit dem installierten Paket:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

Die Website veröffentlicht ihre Seiten außerdem in zwei Dateien für Sprachmodelle:

- [`llms.txt`](https://paperpic.dev/llms.txt) listet alle Seiten auf, jeweils mit Beschreibung und einem Link zur Markdown-Fassung.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) enthält alle Seiten in einer einzigen Datei.

Du kannst auch jede Seite als Markdown lesen: Hänge `.md` an ihre URL an, etwa `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) stellt diese Dokumentation über seinen MCP-Server für Agenten bereit, zusammen mit Regeln zum Einrichten von PaperPic. Wenn dein Agent Context7 bereits nutzt, bitte ihn, die Dokumentation von `/paperpic/paperpic` zu verwenden.
