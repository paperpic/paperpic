---
title: Modifica
description: "Come funziona la modalità di modifica di PaperPic, da Modifica ad Applica: strumenti, annullamento e ripristino, anteprima ed eventi per il tuo codice."
---

# Modifica

La foto di un documento di solito ha bisogno di qualche ritocco prima di valere la pena di conservarla. La modalità di modifica li raccoglie: l’utente fa i cambiamenti, li controlla e li applica tutti insieme. Nel [playground](../playground) puoi provare la modalità di modifica completa.

## Il flusso

1. L’utente preme Modifica, la matita nella barra degli strumenti. La barra degli strumenti si nasconde, così niente copre l’immagine, e la barra di modifica compare in basso nel visualizzatore.
2. Ruota a sinistra e Capovolgi aggiungono subito un cambiamento. Gli altri strumenti aprono un pannello nella barra di modifica, e premendo Fatto ciò che l’utente ha scelto lì si aggiunge come un solo cambiamento. Con Annulla l’ultima azione e Ripeti si torna indietro e avanti tra i cambiamenti.
3. Premendo Applica, il visualizzatore calcola il risultato e torna alla visualizzazione. Annulla scarta i cambiamenti non ancora applicati, e prima chiede conferma se ce ne sono.

L’immagine non cambia finché l’utente non preme Applica. Fino ad allora, i cambiamenti sono un elenco di cui il visualizzatore mostra l’anteprima.

In un visualizzatore stretto, la barra di modifica ha due righe: in alto gli strumenti, o il pannello dello strumento aperto, e in basso Annulla a sinistra e Applica, o Fatto, a destra. Da 38rem di larghezza, tutto sta su una riga. In entrambi i casi la barra mantiene la sua altezza quando si apre uno strumento, così l’immagine resta al suo posto. Un punto segna Regola, Pulisci e Filigrana mentre la loro impostazione è in uso.

## Strumenti

| Strumento                                   | Cosa fa                                                                    | Id            |
| ------------------------------------------- | -------------------------------------------------------------------------- | ------------- |
| [Ritaglia](./tools/crop)                    | Tiene la parte dell’immagine dentro quattro angoli                         | `crop`        |
| [Raddrizza](./tools/straighten)             | Trasforma una foto scattata di sbieco in una pagina piatta                 | `perspective` |
| [Ruota a sinistra](./tools/rotate-and-flip) | Ruota l’immagine di un quarto di giro a sinistra                           | `rotate`      |
| [Capovolgi](./tools/rotate-and-flip)        | Capovolge l’immagine da sinistra a destra                                  | `flip`        |
| [Regola](./tools/adjust)                    | Cambia la luminosità e il contrasto                                        | `adjust`      |
| [Pulisci](./tools/clean-up)                 | Trasforma il documento in grigio, o in un bianco e nero nitido senza ombre | `finish`      |
| [Copri](./tools/redact)                     | Copre un’area con nero o bianco pieni                                      | `redact`      |
| [Filigrana](./tools/watermark)              | Ripete una riga di testo su tutta l’immagine                               | `watermark`   |

L’opzione [`tools`](../reference/options#tools) sceglie quali offre la barra di modifica:

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  tools: ['crop', 'perspective', 'rotate'],
})
```

== Vue

```vue
<script setup lang="ts">
import type { ToolId } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']
</script>

<template>
  <PaperPic src="/receipt.jpg" :tools />
</template>
```

== React

```tsx
import type { ToolId } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']

export function Receipt() {
  return <PaperPic src="/receipt.jpg" tools={tools} />
}
```

:::

Ritaglia, Raddrizza, Copri, Regola, Pulisci e Filigrana aprono un pannello al posto degli strumenti. Mentre uno di loro è aperto, gli altri strumenti, Annulla l’ultima azione, Ripeti e Applica sono disattivati. Fatto, o `Invio`, aggiunge ai cambiamenti ciò che è scelto nello strumento, e Annulla questo strumento, o `Esc`, lo scarta.

Dentro un pannello, l’immagine appare come sarà il risultato, Pulisci e filigrana compresi. Ritaglia e Raddrizza la mostrano senza filigrana, che viene disposta di nuovo sull’immagine che lasciano, e Raddrizza mostra anche la foto senza il bianco e nero, così i bordi della carta restano visibili.

## Anteprima e risultato {#apply}

Durante la modifica, il visualizzatore mostra l’anteprima dei cambiamenti su una copia dell’immagine di circa 2 megapixel, così resta veloce con foto grandi. Con molto zoom, l’anteprima sembra più morbida del risultato. Quando si applicano le modifiche, ogni cambiamento viene calcolato alla risoluzione piena, o a [`maxOutputSize`](../reference/options#maxoutputsize), in un Web Worker.

Una volta avviata, l’applicazione delle modifiche non si può interrompere. Blocca i controlli e mostra un messaggio mentre è in corso. Poi il risultato sostituisce l’immagine visualizzata e il visualizzatore torna alla modalità di visualizzazione. Se fallisce, la modifica resta aperta, così l’utente può riprovare.

La cronologia resta anche dopo l’applicazione delle modifiche. Quando l’utente preme di nuovo Modifica, ritrova gli stessi cambiamenti, e con Annulla l’ultima azione può tornare oltre le modifiche applicate, fino all’originale. Il pulsante Applica torna disponibile appena qualcosa cambia, e premendo Annulla si torna alle ultime modifiche applicate. Ogni risultato si calcola a partire dall’originale, quindi al tuo codice basta l’ultimo. Perché ogni modifica parta invece dal risultato, usa [`keepHistory: false`](../reference/options#keephistory).

## Cosa riceve il tuo codice

| Evento   | Quando                                                                          |
| -------- | ------------------------------------------------------------------------------- |
| `apply`  | Quando il risultato è pronto, con `{ blob, width, height, type }`               |
| `change` | Ogni volta che l’utente o un metodo cambiano lo [stato](../reference/state)     |
| `error`  | Quando l’immagine non si carica, o una modifica non si può mostrare o applicare |

:::tabs key:framework
== JavaScript

```ts
pic.on('apply', ({ blob }) => upload(blob))
pic.on('error', ({ error }) => console.error(error))
```

== Vue

```vue
<PaperPic
  src="/receipt.jpg"
  @apply="({ blob }) => upload(blob)"
  @error="({ error }) => console.error(error)"
/>
```

== React

```tsx
<PaperPic
  src="/receipt.jpg"
  onApply={({ blob }) => upload(blob)}
  onError={({ error }) => console.error(error)}
/>
```

:::

## Cosa scarta i cambiamenti

- Annulla, dopo che l’utente conferma, o [`cancel()`](../reference/methods#cancel), che non chiede conferma.
- Un nuovo `src`, o [`reload()`](../reference/methods#reload), durante la modifica.
- Un cambio di `editable` durante la modifica.
- La disattivazione di [`keepHistory`](../reference/options#keephistory) durante la modifica, se sono già state applicate delle modifiche.

Dopo aver applicato le modifiche, passare di nuovo lo stesso `src` non fa nulla, quindi il risultato resta visualizzato. [`reload()`](../reference/methods#reload) riporta l’originale e cancella la cronologia.

## Tastiera

Con il focus sul visualizzatore, ci sono tasti per annullare, ripetere, confermare e annullare la modifica. [Accessibilità](./accessibility#keyboard) li elenca tutti.
