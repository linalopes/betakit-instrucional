# beta kit — animação de orientação · v1

**Data:** 01/12/2026 · **Document:** beta kit — um livro instrucional habitável · **Role:** Motion Designer & UI Graphic Designer · **Page:** Device Orientation Notice

Animação curta da tela "gire seu dispositivo". Um smartphone amarelo em pixel art gira de retrato para paisagem, com uma seta segmentada branca e um mini makerspace em pixel art na tela. Feita só com SVG e CSS: sem JavaScript, sem bibliotecas e sem fontes ou imagens raster dentro do SVG.

## Arquivos

| arquivo | uso |
|---|---|
| `orientation.svg` | **Asset de produção.** SVG editável e animado. Traz o mesmo CSS embutido em `<style>`, então também anima sozinho, inclusive dentro de `<img>`. |
| `orientation.css` | **Asset de produção.** Animação + cores, para usar com o SVG inline. |
| `orientation-static.svg` | Pose horizontal fixa, para `prefers-reduced-motion`. |
| `previews/orientation-animation.gif` | Só para avaliação visual (25 fps, 360 px). |
| `previews/orientation-screen.png` | Composição completa, 390 × 844 @3x. |
| `previews/orientation-board.png` | Prancha de revisão 1920 × 1080 (Canva). |

## Estrutura do SVG

```
svg.bk-orientation   viewBox="0 0 280 240"
└─ g translate(140 128)          ← pivô de rotação = (140, 128)
   ├─ g#rotation-arrow .bk-arrow   seta (5 segmentos + ponta) + sombra dura
   ├─ g#shadow .bk-shadow          translate(6 6) → .bk-rotor → silhueta ink
   └─ g#phone .bk-phone
      └─ g.bk-rotor                ← elemento que gira
         ├─ corpo, alto-falante, botão, borda lateral
         └─ g#screen .bk-screen
            └─ g#screen-content    mapa pixel art 30 × 16 (células de 4 u) + avatar
```

- A sombra dura fica num grupo separado, deslocado (6, 6) **fora** da rotação. Assim ela aponta sempre para baixo e para a direita, como pede a identidade, em qualquer ângulo.
- O mapa é desenhado em coordenadas de paisagem e rotacionado em −90° dentro da tela. No retrato ele aparece deitado e só fica "de pé" quando o celular gira. É a própria mensagem da tela.
- Os cantos do celular são "arredondados" em degraus de pixel (4 u). Assim a forma continua dentro dos raios binários da marca (0 / pill).

## Valores

| parâmetro | valor |
|---|---|
| viewBox | `0 0 280 240` (sem cortes em nenhum ângulo: o raio máximo do celular + sombra é ≈ 96 u; a seta vai até 116 u) |
| pivô | (140, 128) no viewBox · `transform-origin: 0 0` · `transform-box: view-box` |
| tamanho sugerido | `width: min(78vw, 320px); height: auto` |
| duração do ciclo | `3.6s`, `infinite` (variável `--bk-o-duration`) |
| 0 – 14 % (0 – 0,50 s) | pausa na vertical |
| 14 – 40 % (0,50 – 1,44 s) | rotação 0 → 90°, `cubic-bezier(0.65, 0, 0.25, 1)` |
| 40 – 82 % (1,44 – 2,95 s) | pausa na horizontal (1,5 s) |
| 82 – 100 % (2,95 – 3,60 s) | retorno 90 → 0°, `cubic-bezier(0.45, 0, 0.55, 1)` |
| seta | os segmentos acendem em amarelo em sequência durante o giro (atrasos de 0 a 0,5 s, passo de 0,1 s); no retorno a seta baixa para 25 % de opacidade, para nunca contradizer o movimento |
| avatar | anda 3 pixels para dentro do makerspace durante a pausa horizontal (`steps`) |
| sombra dura | celular 6 u · seta 4 u · ink `#0D0E12` |
| contorno | corpo 4 u · tela 3 u · ink |

## Cores (variáveis CSS)

As cores usam os tokens da aplicação quando eles existem (`--color-yellow`, `--color-ink`…) e, se não existirem, os hex do Manual V1. Para sobrescrever, use as variáveis locais `--bk-o-*` em `.bk-orientation`. Os atributos `fill` com hex também ficam no SVG, para edição no Figma, Illustrator ou Canva.

| variável | padrão |
|---|---|
| `--bk-o-phone` | yellow `#FAD01D` |
| `--bk-o-phone-edge` | gold `#E8C223` |
| `--bk-o-ink` | ink `#0D0E12` |
| `--bk-o-arrow` / `--bk-o-arrow-flash` | white `#FFFFFF` / yellow |
| `--bk-o-map-garden` | purple `#6D18FF` |
| `--bk-o-map-paper` / `-gold` / `-white` / `-blue` | paper / yellow / white / blue `#0254FF` |

## Integração (para a AI de desenvolvimento)

Opção A, recomendada (inline):
1. Cole o conteúdo de `orientation.svg` no componente **sem** o bloco `<style>`. O SVG funciona igual com ele; removê-lo só evita duplicar regras.
2. Importe `orientation.css` uma vez.
3. Use uma única instância por página, porque o id `bk-screen-clip` precisa ser único.

Opção B (`<img>`), com fallback estático:

```html
<picture>
  <source srcset="orientation-static.svg" media="(prefers-reduced-motion: reduce)">
  <img src="orientation.svg" alt="" width="280" height="240">
</picture>
```

O texto da tela já carrega a mensagem. Por isso o SVG pode ficar com `aria-hidden="true"` (ou `alt=""`) no componente.

**Reduced motion:** `orientation.css` já inclui `@media (prefers-reduced-motion: reduce)`, que desliga todas as animações e fixa a pose horizontal. `orientation-static.svg` é a mesma pose como arquivo.

**Compatibilidade:** usa só `transform: rotate/translate`, `opacity` e `fill` em `@keyframes`. A rotação é feita via `transform-origin: 0 0` dentro de um grupo já transladado para o pivô, o padrão mais estável entre Safari (iOS e macOS) e Chrome (Android e desktop). Testado com renderização no Chrome. O Safari deve ser verificado em aparelho na integração.

## Composição da tela (proposta)

Fundo purple, wordmark "beta kit" no topo (caixa yellow, contorno de 3 px e sombra dura de 4 px) e, centralizados, animação → título → texto.

- Título: Virgil 44 px, white — *gire seu dispositivo*
- Texto: Montserrat Regular 18 px / 1.45, white, máx. ~19em — *O makerspace digital foi pensado para ser explorado na horizontal.*
- Espaçamento: 12 px entre a animação e o título e entre o título e o texto
- Motivos de "círculos" nas bordas (blue, yellow, paper), só decorativos: sem texto, botões ou menus.

Observação: o texto atual do componente diz "O makerspace foi pensado…". Esta proposta segue o brief e inclui "digital".
