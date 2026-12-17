---
title: Etichette
description: Tutti i testi dell’interfaccia di PaperPic, con la loro chiave e il valore inglese predefinito, per tradurre il componente o cambiarne le parole.
---

# Etichette

Le etichette sono i testi che il componente mostra e quelli che annuncia ai lettori di schermo. Per impostazione predefinita sono in inglese. Passa quelle che vuoi cambiare all’opzione [`labels`](./options#labels), e le altre mantengono il testo inglese.

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  labels: {
    apply: 'Applica',
    cancel: 'Annulla',
    zoomLevel: percent => `Zoom ${percent}%`,
  },
})
```

Cinque etichette sono funzioni, perché il loro testo include un valore. Una funzione è nuova ogni volta che viene creata, e il visualizzatore la considera un cambiamento, quindi crea una volta sola le etichette che contengono funzioni, e non a ogni render.

| Chiave              | Inglese                                                          | Uso                                                                                                                              |
| ------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `adjust`            | Adjust                                                           | Il pulsante che apre il righello di luminosità e contrasto                                                                       |
| `adjustmentLevel`   | Brightness +30                                                   | Funzione del nome e del valore da -100 a 100, annunciata dopo aver spostato il righello di Regola                                |
| `adjustUnavailable` | Not available in black and white                                 | La descrizione di Regola in bianco e nero, che lo disattiva                                                                      |
| `applied`           | Changes applied                                                  | Annunciata quando i cambiamenti sono applicati                                                                                   |
| `apply`             | Apply                                                            | Il pulsante che applica i cambiamenti                                                                                            |
| `applyError`        | The changes could not be applied                                 | Mostrata quando l’applicazione delle modifiche fallisce                                                                          |
| `brightness`        | Brightness                                                       | La scelta della luminosità in Regola, e il nome del suo righello                                                                 |
| `cancel`            | Cancel                                                           | Il pulsante che esce dalla modalità di modifica                                                                                  |
| `cancelTool`        | Cancel this tool                                                 | Il pulsante che chiude uno strumento e scarta i suoi cambiamenti                                                                 |
| `confirm`           | Done                                                             | Il pulsante che chiude uno strumento e conserva i suoi cambiamenti                                                               |
| `contrast`          | Contrast                                                         | La scelta del contrasto in Regola, e il nome del suo righello                                                                    |
| `cornerBottomLeft`  | Bottom left corner                                               | Il nome di una maniglia d’angolo                                                                                                 |
| `cornerBottomRight` | Bottom right corner                                              | Il nome di una maniglia d’angolo                                                                                                 |
| `cornerKeys`        | Arrow keys move it, 10 times further with Shift. Enter finishes. | La descrizione di una maniglia d’angolo o del lato: cosa fanno i tasti e che Invio termina                                       |
| `cornerMoved`       | Top left corner: 120, 80                                         | Funzione della maniglia e della sua posizione in pixel dell’immagine, annunciata dopo aver spostato un angolo o un lato          |
| `cornerSelected`    | Top left corner: tap where it goes                               | Funzione della maniglia, mostrata e annunciata dopo aver premuto una maniglia d’angolo o del lato, finché un tocco non la sposta |
| `cornerTopLeft`     | Top left corner                                                  | Il nome di una maniglia d’angolo                                                                                                 |
| `cornerTopRight`    | Top right corner                                                 | Il nome di una maniglia d’angolo                                                                                                 |
| `crop`              | Crop                                                             | Il pulsante Ritaglia                                                                                                             |
| `cropHint`          | Drag the corners or the sides                                    | Cosa fare in Ritaglia                                                                                                            |
| `discard`           | Discard                                                          | Il pulsante che conferma di perdere i cambiamenti                                                                                |
| `discardQuestion`   | Discard your changes?                                            | La domanda prima di perdere i cambiamenti                                                                                        |
| `download`          | Download                                                         | Il pulsante di download                                                                                                          |
| `edit`              | Edit                                                             | Il pulsante che avvia la modifica                                                                                                |
| `editBar`           | Editing controls                                                 | Il nome della barra di modifica, per i lettori di schermo                                                                        |
| `editing`           | Editing                                                          | Annunciata quando inizia la modalità di modifica                                                                                 |
| `finish`            | Clean up                                                         | Il pulsante Pulisci, e il nome della sua scelta di finitura                                                                      |
| `finishGray`        | Gray                                                             | Sceglie il grigio in Pulisci                                                                                                     |
| `finishLevel`       | Sensitivity 50%                                                  | Funzione della percentuale, annunciata dopo aver spostato il righello di Pulisci                                                 |
| `finishMono`        | Black and white                                                  | Sceglie il bianco e nero in Pulisci                                                                                              |
| `finishOriginal`    | Original                                                         | Sceglie i toni originali in Pulisci, che lo disattiva                                                                            |
| `finishSensitivity` | Sensitivity                                                      | Il nome del righello di Pulisci                                                                                                  |
| `fitHeight`         | Fit to height                                                    | Il pulsante che adatta l’altezza dell’immagine                                                                                   |
| `fitWidth`          | Fit to width                                                     | Il pulsante che adatta la larghezza dell’immagine                                                                                |
| `flip`              | Flip                                                             | Il pulsante Capovolgi                                                                                                            |
| `inUse`             | In use                                                           | La descrizione di Regola o di Pulisci mentre la sua impostazione è in uso, che un punto mostra                                   |
| `keepEditing`       | Keep editing                                                     | Il pulsante che torna alla modifica invece di perdere i cambiamenti                                                              |
| `loadError`         | The image could not be loaded                                    | Mostrata quando l’immagine non si carica                                                                                         |
| `loading`           | Loading image                                                    | Mostrata mentre l’immagine si carica                                                                                             |
| `paper`             | Paper size                                                       | Il nome della scelta del formato carta, in Raddrizza                                                                             |
| `paperA4`           | A4                                                               | Sceglie A4 in Raddrizza                                                                                                          |
| `paperAuto`         | Auto                                                             | Sceglie le proporzioni automatiche in Raddrizza                                                                                  |
| `paperCard`         | Card                                                             | Sceglie il formato di una carta d’identità o bancaria in Raddrizza                                                               |
| `paperLetter`       | Letter                                                           | Sceglie Lettera USA in Raddrizza                                                                                                 |
| `perspective`       | Straighten                                                       | Il pulsante Raddrizza                                                                                                            |
| `perspectiveFound`  | Document found. Check its corners                                | Mostrato e annunciato quando Raddrizza trova il documento                                                                        |
| `perspectiveHint`   | Drag each corner to a corner of the document                     | Cosa fare in Raddrizza                                                                                                           |
| `previewError`      | The changes could not be shown                                   | Mostrata quando un cambiamento non si può mostrare                                                                               |
| `processing`        | Applying changes                                                 | Mostrata mentre si applicano le modifiche                                                                                        |
| `redact`            | Redact                                                           | Il pulsante Copri, e il nome della sua scelta di colore                                                                          |
| `redactAngle`       | Angle 12°                                                        | Funzione dell’angolo in gradi, annunciata dopo aver ruotato l’area di Copri                                                      |
| `redactArea`        | Area                                                             | L’area di Copri, che la sposta per intero                                                                                        |
| `redactBlack`       | Black                                                            | Sceglie il nero in Copri                                                                                                         |
| `redactHint`        | Draw an area over what to hide                                   | Cosa fare in Copri                                                                                                               |
| `redactTurn`        | Turn                                                             | La maniglia che ruota l’area di Copri                                                                                            |
| `redactTurnKeys`    | Arrow keys turn it 1 degree, or 10 with Shift. Enter finishes.   | La descrizione della maniglia che ruota l’area: cosa fanno i tasti, e che Invio termina                                          |
| `redactWhite`       | White                                                            | Sceglie il bianco in Copri                                                                                                       |
| `redo`              | Redo                                                             | Il pulsante Ripeti                                                                                                               |
| `rotateLeft`        | Rotate left                                                      | Il pulsante di rotazione della barra di modifica, e uno dei due di un visualizzatore di sola lettura                             |
| `rotateRight`       | Rotate right                                                     | L’altro pulsante di rotazione di un visualizzatore di sola lettura                                                               |
| `sideBottom`        | Bottom side                                                      | Il nome di una maniglia del lato di Ritaglia                                                                                     |
| `sideLeft`          | Left side                                                        | Il nome di una maniglia del lato di Ritaglia                                                                                     |
| `sideRight`         | Right side                                                       | Il nome di una maniglia del lato di Ritaglia                                                                                     |
| `sideTop`           | Top side                                                         | Il nome di una maniglia del lato di Ritaglia                                                                                     |
| `toolbar`           | Image controls                                                   | Il nome della barra degli strumenti, per i lettori di schermo                                                                    |
| `undo`              | Undo                                                             | Il pulsante Annulla l’ultima azione                                                                                              |
| `viewer`            | Image viewer                                                     | Il nome dell’area che mostra l’immagine, per i lettori di schermo                                                                |
| `watermark`         | Watermark                                                        | Il pulsante Filigrana                                                                                                            |
| `watermarkHint`     | What is this copy for?                                           | Mostrato nel campo vuoto di Filigrana, come esempio di cosa scrivere                                                             |
| `watermarkText`     | Watermark text                                                   | Il nome del campo di Filigrana, per i lettori di schermo                                                                         |
| `zoomIn`            | Zoom in                                                          | Il pulsante Ingrandisci, nella barra degli strumenti e nei pannelli di Ritaglia e Raddrizza                                      |
| `zoomLevel`         | Zoom 150%                                                        | Funzione della percentuale, annunciata dopo uno zoom dalla barra degli strumenti o dalla tastiera                                |
| `zoomOut`           | Zoom out                                                         | Il pulsante Riduci, nella barra degli strumenti e nei pannelli di Ritaglia e Raddrizza                                           |
