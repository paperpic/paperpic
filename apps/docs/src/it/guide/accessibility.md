---
title: Accessibilità
description: Come funziona PaperPic con la tastiera, i lettori di schermo e gli schermi touch, quali preferenze rispetta e cosa deve fornire la tua app.
---

# Accessibilità

Le persone leggono e sistemano documenti con il mouse, con un dito, con la tastiera o con un lettore di schermo. PaperPic punta alle WCAG 2.2 AA, e quasi tutto il lavoro è già incluso. Questa pagina spiega cosa fa e cosa deve aggiungere la tua app.

## Cosa deve fare la tua app

- **Una descrizione.** Passa [`alt`](../reference/options#alt), come «Scontrino del 5 novembre». I lettori di schermo lo leggono come nome dell’immagine.
- **Testi nella lingua dell’utente.** I lettori di schermo annunciano i pulsanti e i cambiamenti, quindi traducili con [`labels`](./labels).
- **I tuoi controlli, se ce ne sono.** Con `toolbar: false`, i pulsanti che crei sostituiscono quelli integrati, e servono loro nomi propri e supporto da tastiera.
- **Un focus visibile.** Evita che il tuo CSS nasconda il contorno del focus del visualizzatore.

## Tastiera {#keyboard}

Con il focus nel visualizzatore:

| Tasto                      | Azione                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `+` e `-`                  | Ingrandire e ridurre                                                                        |
| Frecce                     | Spostare                                                                                    |
| `0`                        | Adattare l’immagine intera                                                                  |
| `Ctrl+Z`                   | Annulla l’ultima azione                                                                     |
| `Ctrl+Maiusc+Z` o `Ctrl+Y` | Ripeti                                                                                      |
| `Invio`                    | Conferma lo strumento aperto, altrimenti applica le modifiche                               |
| `Esc`                      | Rilascia un angolo selezionato, chiude lo strumento aperto, altrimenti annulla le modifiche |

Su macOS, `Cmd` funziona come `Ctrl`. Con il focus su un pulsante, `Invio` preme invece quel pulsante. Prima di annullare le modifiche, `Esc` chiede conferma. Con `toolbar: false`, `Esc` chiude ancora uno strumento, ma non annulla la modifica: decide la tua interfaccia.

- **Barra degli strumenti e barra di modifica.** Tab raggiunge ogni barra, e al suo interno le frecce passano da un pulsante all’altro, con `Home` e `Fine` per il primo e l’ultimo.
- **Maniglie.** Con Ritaglia o Raddrizza aperto, Tab passa da una maniglia all’altra: prima gli angoli, poi i lati di Ritaglia. Le frecce spostano quella con il focus di 1 pixel dello schermo, o di 10 con Maiusc. I lettori di schermo sentono questi tasti, e che Invio termina, nella descrizione di ogni maniglia.
- **Righelli.** I righelli di Regola e di Pulisci sono cursori nativi: le frecce, `Pag su`, `Pag giù`, `Home` e `Fine` li spostano. `Invio` conserva il valore, come il pulsante Fatto, e `Esc` chiude lo strumento senza di esso.
- **Campo.** Il campo di Filigrana tiene per il suo testo gli altri tasti, quindi le scorciatoie del visualizzatore aspettano finché ha il focus. `Invio` conserva il testo, come il pulsante Fatto, e `Esc` chiude lo strumento senza di esso.

## Lettori di schermo

- L’immagine ha il ruolo di immagine, con `alt` come nome. Senza `alt`, i lettori di schermo la saltano.
- La barra degli strumenti e la barra di modifica hanno un nome proprio, come «Controlli dell’immagine» e «Controlli di modifica».
- Un annuncio segnala ciò che l’utente non vede dal solo focus: il caricamento dell’immagine, il livello di zoom, l’inizio della modalità di modifica, un documento trovato da Raddrizza, un angolo selezionato e la posizione di un angolo spostato, il valore di un righello, il risultato dell’applicazione delle modifiche e ogni errore.
- Le finiture di Pulisci sono pulsanti che dicono se sono premuti. Uno strumento in uso, che un punto segna sullo schermo, è descritto come «Attivo». In bianco e nero, Regola è descritto con il motivo per cui è disattivato.

## Schermi touch

- Con `any-pointer: coarse`, i pulsanti e le maniglie misurano almeno 44 pixel. Qualsiasi schermo touch lo soddisfa, anche su un portatile con touchpad.
- Su uno schermo stretto, gli strumenti della barra di modifica si restringono fino a 36 pixel di larghezza prima che la loro riga scorra in orizzontale. Una sfumatura sul bordo della riga indica che ci sono altri strumenti.
- Mentre un dito trascina un angolo, una lente d’ingrandimento mostra la zona sotto il dito.
- Un angolo si sposta anche senza trascinare: premi la sua maniglia e poi tocca il punto in cui va. Funziona anche con il mouse.
- Finché l’immagine è adattata, un dito scorre la pagina, così il visualizzatore non intrappola nessuno. Con lo zoom, sposta l’immagine.

## Preferenze

- **Movimento ridotto.** Con `prefers-reduced-motion: reduce`, i pulsanti cambiano stato senza transizioni, e gli angoli vanno subito sul documento trovato da Raddrizza, senza scorrere.
- **Colori forzati.** Nel contrasto elevato di Windows e negli altri modi a colori forzati, i pulsanti premuti e le azioni principali mantengono un contorno visibile.
- **Modalità scura.** I colori seguono il `color-scheme` della tua pagina, che può seguire il sistema. Vedi [Stili](./styling#dark-mode).
