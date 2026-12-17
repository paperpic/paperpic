---
title: Wasserzeichen
description: Wie Wasserzeichen in PaperPic eine Textzeile über das ganze Bild wiederholt, etwa wofür die Kopie eines Ausweises ist, und was es nicht verhindern kann.
---

# Wasserzeichen

Die Kopie eines Ausweises oder eines Kassenbons kann überall landen, und nichts darauf sagt, wofür sie gedacht war. Wasserzeichen wiederholt eine Textzeile über das ganze Bild, etwa „Nur für die Wohnungsbewerbung Hauptstraße 5“, damit sich die Kopie schwerer für etwas anderes verwenden lässt.

<Demo src="/samples/receipt.jpg" alt="Ein Kassenbon" :tools="['watermark']" watermark="Nur für die Spesenabrechnung März" />

## So geht’s

1. Drücke Bearbeiten, dann Wasserzeichen. Ein Eingabefeld tritt an die Stelle der Werkzeuge, mit markiertem Text, sodass du ihn einfach übertippst. In dieser Demo schlägt die App einen Text vor.
2. Schreibe, wofür die Kopie ist, bis zu 100 Zeichen. Das Bild zeigt das Wasserzeichen schon beim Tippen.
3. Drücke Fertig oder `Enter`, um es als eine Änderung zu behalten. Mit Dieses Werkzeug abbrechen oder `Esc` schließt du Wasserzeichen, ohne etwas zu ändern.

Während du tippst, schreiben auch die übrigen Tasten in das Feld, daher warten die Tastenkürzel des Viewers, bis Wasserzeichen geschlossen ist.

Hat das Bild schon ein Wasserzeichen, öffnet sich Wasserzeichen mit dessen Text, damit du ihn ändern kannst. Zum Entfernen leerst du das Feld und drückst Fertig: Die Änderungen danach bleiben. Mit Rückgängig würdest du dagegen auch diese Änderungen entfernen.

Die Textzeilen laufen schräg über das Bild, in einem halb durchsichtigen Grau, das auf hellen und dunklen Stellen gleichermaßen sichtbar ist. Die Schriftgröße richtet sich nach dem Bild, sodass der Text bei jeder Auflösung gleich aussieht, und sie wird kleiner, wenn der Text für eine Zeile zu lang ist. Der Text bleibt gerade, egal wie das Bild gedreht oder gespiegelt wird, und sein Aussehen ist fest. Zuschneiden und Begradigen zeigen das Bild ohne ihn, weil er über dem Bild, das sie hinterlassen, neu angeordnet wird.

## Was es kann und was nicht {#limits}

- Das Wasserzeichen kommt nach allen anderen Änderungen, sodass Anpassen und Bereinigen es nie verblassen lassen, und es liegt auch über den Bereichen von [Abdecken](./redact).
- Beim Übernehmen wird es in die Pixel des Ergebnisses geschrieben, sodass jede Kopie der Datei es trägt.
- Es macht eine Kopie nicht sicher. Es erschwert die Weiterverwendung und zeigt, wofür die Kopie gedacht war, aber mit einem Bildbearbeitungsprogramm oder einem KI-Werkzeug lässt es sich entfernen. Was wirklich verborgen bleiben muss, überdeckst du mit [Abdecken](./redact).

Der Viewer behält das Quellbild, bis der Verlauf endet, auch nach dem Übernehmen, daher holst du mit Rückgängig das Bild ohne Wasserzeichen zurück. Teile immer das übernommene Ergebnis, nie das Quellbild. Soll der Nutzer das Wasserzeichen nach dem Übernehmen nicht mehr rückgängig machen können, setze [`keepHistory: false`](../../reference/options#keephistory): Dann beginnt jede Bearbeitung beim Ergebnis.

## Einen Text vorschlagen {#propose}

Weiß deine App, wofür die Kopie ist, schlägt die Option [`watermark`](../../reference/options#watermark) den Text vor. Wasserzeichen öffnet sich damit, solange das Bild kein Wasserzeichen hat, und der Nutzer kann ihn behalten, ändern oder entfernen. Die Option fügt selbst kein Wasserzeichen hinzu: Der Nutzer drückt weiterhin Wasserzeichen und dann Fertig.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'Ein Ausweis',
  watermark: 'Nur für die Wohnungsbewerbung Hauptstraße 5',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="Ein Ausweis" watermark="Nur für die Wohnungsbewerbung Hauptstraße 5" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="Ein Ausweis" watermark="Nur für die Wohnungsbewerbung Hauptstraße 5" />
```

:::

## Aus dem Code

Wasserzeichen ist standardmäßig in der Bearbeitungsleiste, mit der Id `'watermark'` in [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) setzt den Text aus dem Code, und ein leerer Text entfernt das Wasserzeichen. Ist kein Werkzeug offen, fügt es sofort eine Änderung hinzu. Der Bearbeitungsmodus beginnt erst, wenn das Bild geladen ist, also rufe beides bei [`load`](../../reference/events#load) auf:

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Nur für die Wohnungsbewerbung Hauptstraße 5' })
})
```

Solange Wasserzeichen offen ist, ändert `setWatermark()` den Text seines Felds, und [`confirmTool()`](../../reference/methods#confirmtool) behält ihn als eine Änderung. Mit `toolbar: false` ist das Feld nicht auf dem Bildschirm, nimm den Text also in einem eigenen Feld entgegen. `watermark` im [Zustand](../../reference/state) enthält den geltenden Text, oder den des Felds, solange Wasserzeichen offen ist.
