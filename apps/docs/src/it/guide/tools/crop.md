---
title: Ritaglia
description: Come Ritaglia di PaperPic tiene la parte della foto con il documento, con maniglie sugli angoli e sui lati, una lente e la tastiera.
---

# Ritaglia

La foto di un documento mostra spesso il tavolo, una mano o altri fogli intorno. Ritaglia tiene il rettangolo che contiene il documento e scarta il resto.

<Demo src="/samples/receipt.jpg" alt="Uno scontrino" :tools="['crop']" />

## Come si usa

1. Premi Modifica, poi Ritaglia. Dentro l’immagine compare un rettangolo, con una maniglia a ogni angolo e una al centro di ogni lato.
2. Trascina gli angoli o i lati finché il rettangolo non inquadra il documento. Il pannello di Ritaglia ha i pulsanti dello zoom, così puoi ingrandire per posizionarli con precisione.
3. Premi Fatto, o `Invio`, per aggiungere il ritaglio ai cambiamenti. Annulla questo strumento, o `Esc`, chiude Ritaglia senza cambiare nulla.

Mentre Ritaglia è aperto, l’immagine appare come sarà il risultato, con Regola e Pulisci compresi. Il ritaglio è un cambiamento come gli altri: si toglie con Annulla l’ultima azione e diventa permanente quando premi Applica.

## Maniglie

- Un angolo sposta i due lati che vi si incontrano. La maniglia al centro di un lato sposta solo quel lato, anche se il dito devia lungo di esso.
- Le maniglie restano dentro l’immagine, e il rettangolo non si capovolge mai.
- Con il dito o una penna, una lente d’ingrandimento mostra la zona sottostante mentre si trascina una maniglia, così non si nasconde dove finisce.
- Senza trascinare, premi una maniglia e poi tocca il punto in cui va. Fino ad allora la maniglia resta evidenziata, i pulsanti dello zoom ingrandiscono verso di essa, e `Esc` la rilascia.
- Con la tastiera, Tab passa prima per gli angoli e poi per i lati, e le frecce spostano la maniglia con il focus di 1 pixel dello schermo, o di 10 con Maiusc. Un lato si muove solo verso il lato opposto o in direzione contraria. `+` e `-` ingrandiscono e riducono verso la maniglia con il focus. I lettori di schermo annunciano ogni spostamento.

## Ritaglia o Raddrizza?

Ritaglia tiene un rettangolo così com’è. In una foto scattata di sbieco, il documento sembra un trapezio, e nessun rettangolo lo contiene bene. In quei casi usa [Raddrizza](./straighten): sposta ogni angolo per conto suo e rende la pagina piatta.

## Dal codice

Ritaglia è nella barra di modifica per impostazione predefinita, con l’id `'crop'` in [`tools`](../../reference/options#tools). Con `toolbar: false`, aprilo con [`openTool()`](../../reference/methods#opentool) e chiudilo con [`confirmTool()`](../../reference/methods#confirmtool) o [`cancelTool()`](../../reference/methods#canceltool):

```ts
pic.edit()
pic.openTool('crop')

// Più tardi, da un tuo pulsante
pic.confirmTool()
```
