---
title: Che cos’è PaperPic?
description: "PaperPic è uno scanner di documenti e visualizzatore di immagini open source per app web: raddrizza, ritaglia e pulisci foto di documenti, poi zooma."
---

# Che cos’è PaperPic?

Le foto dei documenti arrivano storte, con ombre e piene di sfondo. PaperPic le mostra in un visualizzatore dove si può zoomare, e permette di raddrizzare e pulire ogni foto prima che la tua app la conservi, come farebbe un’app scanner.

## Cosa fa

- **Visualizzare.** Zoomare con i pulsanti, la rotellina, il pizzico, un doppio clic o la tastiera, spostare l’immagine e adattare l’immagine intera, la sua larghezza o la sua altezza. Un visualizzatore di sola lettura può anche ruotare l’immagine.
- **Modificare.** Nella modalità di modifica, l’utente può ritagliare, raddrizzare una foto scattata di sbieco, ruotare, capovolgere, regolare luminosità e contrasto, e pulire il documento in grigio o in bianco e nero. Ogni cambiamento si può annullare, anche dopo l’applicazione delle modifiche.
- **Consegnare.** Quando si applicano le modifiche, PaperPic calcola il risultato alla risoluzione piena e lo passa al tuo codice come `Blob`. Un pulsante di download può anche salvarlo.

Ogni passo avviene solo quando l’utente lo chiede. Niente cambia la foto da solo.

## Cosa non fa

- Non carica nulla. La tua app decide cosa fare con il risultato.
- Non apre file PDF, solo immagini.
- Non trova sempre da solo il documento: quando non è sicuro, l’utente trascina gli angoli.
- Non apre la fotocamera da solo. Sul telefono la offre il campo file, come mostra [Allega e scansiona](../examples/attach-and-scan).

## Pacchetti

| Pacchetto         | Da usare con                                      |
| ----------------- | ------------------------------------------------- |
| `@paperpic/core`  | JavaScript senza framework, o qualsiasi framework |
| `@paperpic/vue`   | Vue 3.5 o successivo                              |
| `@paperpic/react` | React 19 o successivo                             |
| `@paperpic/nuxt`  | Nuxt 4                                            |

Il core e i due componenti hanno le stesse opzioni, gli stessi eventi e metodi, e il core non ha dipendenze a runtime. In un’app Nuxt, `@paperpic/nuxt` prepara per te il componente Vue. La modifica gira in un Web Worker, quindi la pagina resta reattiva con foto grandi.

## Provalo

Nel [playground](../playground) puoi modificare uno scontrino di esempio, o una tua foto che non lascia mai il browser. Per aggiungere PaperPic alla tua app, vai a [Primi passi](./getting-started).
