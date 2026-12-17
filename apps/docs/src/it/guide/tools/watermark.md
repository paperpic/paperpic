---
title: Filigrana
description: Come Filigrana di PaperPic ripete una riga di testo su tutta l’immagine, come lo scopo della copia di un documento d’identità, e cosa non può impedire.
---

# Filigrana

La copia di un documento d’identità o di uno scontrino può finire ovunque, e niente su di essa dice a cosa serviva. Filigrana ripete una riga di testo su tutta l’immagine, come «Solo per l’affitto di via Roma 5», così è più difficile usare la copia per altro.

<Demo src="/samples/receipt.jpg" alt="Uno scontrino" :tools="['watermark']" watermark="Solo per la nota spese di marzo" />

## Come si usa

1. Premi Modifica, poi Filigrana. Un campo prende il posto degli strumenti, con il testo selezionato, così ciò che scrivi lo sostituisce. In questa demo, l’app propone un testo.
2. Scrivi a cosa serve la copia, fino a 100 caratteri. L’immagine mostra la filigrana mentre scrivi.
3. Premi Fatto, o `Invio`, per conservarla come un solo cambiamento. Annulla questo strumento, o `Esc`, chiude Filigrana senza cambiare nulla.

Mentre scrivi, anche gli altri tasti scrivono nel campo, quindi le scorciatoie del visualizzatore aspettano che Filigrana si chiuda.

Se l’immagine ha già una filigrana, lo strumento Filigrana si riapre con il suo testo, così puoi cambiarlo. Per toglierla, svuota il campo e premi Fatto: i cambiamenti venuti dopo restano. Con Annulla l’ultima azione, invece, toglieresti anche quei cambiamenti.

Le righe di testo attraversano l’immagine in diagonale, in un grigio semitrasparente che si vede sia sulle parti chiare sia su quelle scure. La dimensione del testo segue quella dell’immagine, quindi appare uguale a qualsiasi risoluzione, e si riduce quando il testo è troppo lungo per una riga. Resta dritto qualunque siano le rotazioni e i capovolgimenti, e il suo aspetto è fisso. Ritaglia e Raddrizza mostrano l’immagine senza filigrana, perché viene disposta di nuovo sull’immagine che lasciano.

## Cosa fa e cosa no {#limits}

- La filigrana arriva dopo tutti gli altri cambiamenti, quindi Regola e Pulisci non la sbiadiscono mai, e sta sopra anche alle aree di [Copri](./redact).
- Quando si applicano le modifiche, viene scritta nei pixel del risultato, quindi ogni copia del file la porta.
- Non rende sicura una copia. Scoraggia il riuso e mostra a cosa serviva la copia, ma chiunque può toglierla con un editor di immagini o con uno strumento di IA. Per nascondere qualcosa davvero, coprilo con [Copri](./redact).

Il visualizzatore conserva l’immagine originale finché la cronologia non viene cancellata, anche dopo l’applicazione delle modifiche, quindi con Annulla l’ultima azione ricompare l’immagine senza filigrana. Condividi sempre il risultato modificato, mai l’immagine originale. Perché l’utente non possa più annullare la filigrana dopo l’applicazione delle modifiche, usa [`keepHistory: false`](../../reference/options#keephistory): così ogni modifica parte dal risultato.

## Proporre un testo {#propose}

Quando la tua app sa a cosa serve la copia, l’opzione [`watermark`](../../reference/options#watermark) propone il testo. Filigrana si apre con esso finché l’immagine non ha una filigrana, e l’utente può conservarlo, cambiarlo o toglierlo. L’opzione da sola non aggiunge nessuna filigrana: l’utente deve comunque premere Filigrana e poi Fatto.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'Un documento d’identità',
  watermark: 'Solo per l’affitto di via Roma 5',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="Un documento d’identità" watermark="Solo per l’affitto di via Roma 5" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="Un documento d’identità" watermark="Solo per l’affitto di via Roma 5" />
```

:::

## Dal codice

Filigrana è nella barra di modifica per impostazione predefinita, con l’id `'watermark'` in [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) imposta il testo dal codice, e un testo vuoto toglie la filigrana. Senza nessuno strumento aperto, aggiunge subito un cambiamento. La modalità di modifica inizia solo quando l’immagine è caricata, quindi fai entrambe le chiamate su [`load`](../../reference/events#load):

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Solo per l’affitto di via Roma 5' })
})
```

Mentre lo strumento Filigrana è aperto, `setWatermark()` cambia il testo del suo campo, e [`confirmTool()`](../../reference/methods#confirmtool) lo conserva come un solo cambiamento. Con `toolbar: false`, il campo non è sullo schermo, quindi raccogli il testo in un campo tuo. Il `watermark` dello [stato](../../reference/state) contiene il testo in uso, o quello del campo mentre lo strumento Filigrana è aperto.
