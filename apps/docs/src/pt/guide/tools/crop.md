---
title: Recortar
description: Como a ferramenta Recortar do PaperPic mantém a parte da foto que contém o documento, com alças nos cantos e nos lados, uma lupa e o teclado.
---

# Recortar

A foto de um documento costuma mostrar a mesa, uma mão ou outros papéis em volta. Recortar mantém o retângulo que contém o documento e descarta o resto.

<Demo src="/samples/receipt.jpg" alt="Um recibo" :tools="['crop']" />

## Como usar

1. Toque em Editar e depois em Recortar. Um retângulo aparece dentro da imagem, com uma alça em cada canto e outra no meio de cada lado.
2. Arraste os cantos ou os lados até o retângulo enquadrar o documento. O painel de Recortar tem botões de zoom, então você pode ampliar para posicioná-los com precisão.
3. Toque em Concluído, ou `Enter`, para adicionar o recorte às alterações. Cancelar esta ferramenta, ou `Esc`, fecha Recortar sem mudar nada.

Enquanto Recortar está aberto, a imagem aparece como o resultado vai ficar, com Ajustar e Limpar incluídos. O recorte é uma alteração como qualquer outra: ela é removida com Desfazer e se torna permanente ao tocar em Aplicar.

## Alças

- Um canto move os dois lados que se encontram nele. A alça no meio de um lado move só esse lado, mesmo que o dedo se desvie ao longo dele.
- As alças ficam dentro da imagem, e o retângulo nunca se inverte.
- Com o dedo ou uma caneta, uma lupa mostra a área embaixo enquanto uma alça é arrastada, para não esconder onde ela vai parar.
- Sem arrastar, pressione uma alça e depois toque onde ela vai. Até lá a alça fica destacada, os botões de zoom ampliam em direção a ela, e `Esc` a solta.
- Pelo teclado, Tab passa pelos cantos e depois pelos lados, e as setas movem a alça com foco 1 pixel da tela, ou 10 com Shift. Um lado só se aproxima do lado oposto ou se afasta dele. `+` e `-` dão zoom em direção à alça com foco. Os leitores de tela anunciam cada movimento.

## Recortar ou Endireitar?

Recortar mantém um retângulo como ele é. Numa foto tirada em ângulo, o documento parece um trapézio, e nenhum retângulo se encaixa. Para esses casos, use [Endireitar](./straighten): ele move cada canto separadamente e deixa a página plana.

## Pelo código

Recortar está na barra de edição por padrão, com o id `'crop'` em [`tools`](../../reference/options#tools). Com `toolbar: false`, abra-o com [`openTool()`](../../reference/methods#opentool) e feche-o com [`confirmTool()`](../../reference/methods#confirmtool) ou [`cancelTool()`](../../reference/methods#canceltool):

```ts
pic.edit()
pic.openTool('crop')

// Depois, a partir de um botão seu
pic.confirmTool()
```
