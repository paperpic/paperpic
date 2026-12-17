---
title: Marca d’água
description: Como Marca d’água do PaperPic repete uma linha de texto sobre toda a imagem, como a finalidade da cópia de um documento, e o que não consegue impedir.
---

# Marca d’água

A cópia de um documento de identidade ou de um recibo pode ir parar em qualquer lugar, e nada nela diz para que servia. Marca d’água repete uma linha de texto sobre toda a imagem, como “Só para o aluguel da Rua Principal, 5”, para que fique mais difícil usar a cópia para outra coisa.

<Demo src="/samples/receipt.jpg" alt="Um recibo" :tools="['watermark']" watermark="Só para o reembolso de despesas de março" />

## Como usar

1. Toque em Editar e depois em Marca d’água. Um campo aparece no lugar das ferramentas, com o texto selecionado, então o que você digitar o substitui. Nesta demo, o app propõe um texto.
2. Escreva para que serve a cópia, com até 100 caracteres. A imagem mostra a marca d’água enquanto você digita.
3. Toque em Concluído, ou `Enter`, para mantê-la como uma única alteração. Cancelar esta ferramenta, ou `Esc`, fecha Marca d’água sem mudar nada.

Enquanto você digita, as outras teclas escrevem no campo, então os atalhos do visualizador esperam até Marca d’água fechar.

Se a imagem já tem marca d’água, a ferramenta abre de novo com o texto dela, para que você possa mudá-lo. Para removê-la, esvazie o campo e toque em Concluído: as alterações feitas depois ficam. Com Desfazer, ao contrário, você também removeria essas alterações.

As linhas de texto atravessam a imagem na diagonal, num cinza semitransparente que aparece tanto nas partes claras quanto nas escuras. O tamanho do texto acompanha o da imagem, então ele fica igual em qualquer resolução, e diminui quando o texto é longo demais para uma linha. Ele fica reto quaisquer que sejam as rotações e os espelhamentos, e a sua aparência é fixa. Recortar e Endireitar mostram a imagem sem a marca d’água, porque ela é disposta de novo sobre a imagem que eles deixam.

## O que faz e o que não faz {#limits}

- A marca d’água vem depois de todas as outras alterações, por isso Ajustar e Limpar nunca a apagam, e ela fica também por cima das áreas de [Ocultar](./redact).
- Ao aplicar as alterações, ela é escrita nos pixels do resultado, por isso toda cópia do arquivo a leva.
- Ela não torna uma cópia segura. Desestimula o reaproveitamento e mostra para que a cópia servia, mas qualquer pessoa com um editor de imagens, ou com uma ferramenta de IA, consegue removê-la. Para esconder algo de verdade, cubra-o com [Ocultar](./redact).

O visualizador guarda a imagem original até o histórico ser apagado, mesmo depois de aplicar as alterações, por isso, com Desfazer, a imagem volta sem a marca d’água. Compartilhe sempre o resultado editado, nunca a imagem original. Para que o usuário não possa mais desfazer a marca d’água depois de aplicar as alterações, use [`keepHistory: false`](../../reference/options#keephistory): assim cada edição começa do resultado.

## Propor um texto {#propose}

Quando o seu app sabe para que serve a cópia, a opção [`watermark`](../../reference/options#watermark) propõe o texto. Marca d’água abre com ele enquanto a imagem não tem marca d’água, e o usuário pode mantê-lo, mudá-lo ou removê-lo. A opção não adiciona nenhuma marca d’água por si só: o usuário ainda toca em Marca d’água e depois em Concluído.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'Um documento de identidade',
  watermark: 'Só para o aluguel da Rua Principal, 5',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="Um documento de identidade" watermark="Só para o aluguel da Rua Principal, 5" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="Um documento de identidade" watermark="Só para o aluguel da Rua Principal, 5" />
```

:::

## Pelo código

Marca d’água está na barra de edição por padrão, com o id `'watermark'` em [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) define o texto pelo código, e um texto vazio remove a marca d’água. Sem nenhuma ferramenta aberta, ele adiciona uma alteração na hora. O modo de edição só começa quando a imagem termina de carregar, então faça as duas chamadas no [`load`](../../reference/events#load):

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Só para o aluguel da Rua Principal, 5' })
})
```

Com a ferramenta Marca d’água aberta, `setWatermark()` muda o texto do seu campo, e [`confirmTool()`](../../reference/methods#confirmtool) o mantém como uma única alteração. Com `toolbar: false`, o campo não está na tela, então receba o texto num campo seu. O `watermark` do [estado](../../reference/state) guarda o texto em uso, ou o do campo enquanto a ferramenta Marca d’água está aberta.
