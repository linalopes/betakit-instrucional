# beta kit — ateliê navegável (Tiled · first draft v1)

Data: 2026-12-01 · Documento: beta kit — livro instrucional habitável · Role: design systems + spatial game environment + tileset/tilemap production · Page: Tiled first draft / v1

Mapa top-down 2D criado do zero para o Tiled Map Editor: um ateliê/makerspace do beta kit para exploração individual de professores (sem multiplayer, sem banco de dados, sem autenticação).

## Como abrir
1. Descompacte o ZIP mantendo a estrutura de pastas.
2. No Tiled (macOS): **File → Open File or Project…** e abra `beta-kit.tiled-project` (projeto) ou direto `makerspace.tmj` (mapa).
3. As camadas `Collisions` e `Room Zones` vêm ocultas por padrão; ative o olho no painel Layers para vê-las.

## Arquivos
| arquivo | conteúdo |
|---|---|
| `beta-kit.tiled-project` | projeto nativo, pasta `.` |
| `makerspace.tmj` | mapa JSON 64×48 tiles, 32 px, ortogonal (2048×1536 px) |
| `tilesets/architecture.tsj/.png` | 56 tiles: chão externo, pisos por sala, paredes autotile (16 variações de cantos/junções), janelas, portas, entrada dupla, saída, grelha de ventilação, cercas |
| `tilesets/furniture.tsj/.png` | 192 slots (16×12): mobiliário, máquinas, plantas, árvores, jardim, sinalização e ícones pixel; peças grandes ocupam vários tiles |
| `preview.png` | renderização do mapa entregue (as etiquetas aparecem como texto no Tiled; no preview recebem a tag amarela) |
| `docs/preview-logic.png` | o mesmo mapa com colisões (vermelho), zonas de interação (roxo) e portas (azul) |
| `docs/validation.txt` | relatório das 86 verificações automáticas |

## Escala e composição
- 1 tile = 32 px. Avatar previsto: 1 tile (32×32). Portas com 2 tiles de largura; paredes com 1 tile.
- Salas grandes: **Papelão** (16×13) e **Criatividade** (20×13). **Copa / Cozinha** é o hub central em L que liga tudo e recebe a entrada principal. Médias: Eletrônica (12×10), Impressão 3D (10×10), Laser (10×10 + nicho de exaustão 4×10 com janela, grelha na parede, duto e porta de saída para o pátio externo). Menores: Pedagogia (12×7) e Biblioteca (12×7).
- Jardim fora do edifício: frente (canteiros, bancos, pedras, estufa, área de experimentação com mesa) e lateral leste (caminho, pátio de exaustão). Cerca viva delimita o mapa.
- Paleta do design system beta kit (roxo `#6D18FF`, azul neon `#0254FF`, amarelo sol `#FAD01D`, bege `#EEEADE`, chumbo `#0D0E12`) somada a tons de material (kraft, madeira, folhas). Contornos chumbo e sombra dura deslocada, sem desfoque.

## Camadas
| camada | tipo | uso |
|---|---|---|
| Ground & Garden | tile | grama, caminhos, pátios, cerca viva (colide) |
| Floors | tile | pisos por ambiente, faixa de segurança do laser, capacho |
| Walls & Doors | tile | paredes, janelas, portas, entrada, saída |
| Furniture | tile | móveis e objetos abaixo do avatar |
| Foreground | tile | copas de árvores, dutos, bandeirolas, luminárias, plantas penduradas (`depth = above_player`) |
| Collisions | objetos | 168 retângulos fundidos: `wall`, `obstacle`, `boundary` |
| Interaction Zones | objetos | 32 zonas `interaction` + 11 `door` + 1 `entrance` |
| Spawn Points | objetos | `spawn_main` (jardim, diante da entrada) + 8 pontos por sala |
| Room Zones | objetos | 8 salas (Copa como polígono em L) + 3 zonas externas |
| Labels | objetos texto | nomes visíveis em português |

## Propriedades customizadas
Todas as zonas de interação têm: `id`, `room`, `interaction` (`proximity` · `click` · `enter` · `door`), `content`, `title`, `badge`, `state`. Portas também têm `connects` (ex.: `laser,copa`).

Convenção de `content`: `<sala>/<slug>`, para apontar a `content/<sala>/<slug>.md` (ou JSON). Exemplos:
- `laser_maquina` → `laser/introduction` (proximidade)
- `room_biblioteca` → `biblioteca/index` (ao entrar) · `biblioteca_estantes` → `biblioteca/downloads`
- `pedagogia_mesa_planejamento` → `pedagogia/planos-de-aula` (clique)
- `copa_mini_lousa` → `copa/mini-lousa` (espaço pessoal / Excalidraw)
- `entrance_main` → `onboarding/boas-vindas`

Os tiles também trazem propriedades (`name`/`item`, `collides`, `layer_hint`), úteis para `setCollisionByProperty({ collides: true })` no Phaser como alternativa à camada de objetos.

IDs técnicos em inglês/ASCII estáveis; textos visíveis (`title`, labels) em português.

## Integração (próxima etapa)
Phaser 3: `this.load.tilemapTiledJSON('makerspace', 'makerspace.tmj')`. Como os tilesets são externos (`.tsj`), carregue cada PNG com o nome do tileset (`architecture`, `furniture`) e embuta os tilesets no mapa antes de exportar para o Phaser (Tiled: *Map → Embed Tilesets* ou exportar com a opção "Embed tilesets"), pois o Phaser não lê `.tsj` externos.

## Limitações verificadas
- **A abertura no aplicativo Tiled não foi testada**: o Tiled não estava disponível no ambiente de geração. A validação foi feita por script e com um parser Tiled independente (`pytiled-parser`), que leu o mapa, as 10 camadas e os 2 tilesets sem erro.
- Verificado: sintaxe JSON, existência dos arquivos referenciados, dimensões das spritesheets (256×224 e 512×384), firstgid/GIDs dentro do intervalo, 3072 células em cada tile layer, IDs de objeto únicos, colisões = exatamente as células sólidas, spawn em área livre, todas as salas e todas as 44 zonas alcançáveis a partir do spawn sem atravessar colisões.
- As variações de parede foram resolvidas por máscara de vizinhança no momento da geração; ainda não há Wang set/regras de automapping para pintar novas paredes automaticamente no Tiled.
- Labels usam `fontfamily: sans-serif`; o Tiled usará a fonte do sistema.
- Arte procedural "blockout bonito": legível e coerente, mas propositalmente simples. É uma base para refinar ou substituir tile a tile mantendo o mesmo grid e os mesmos IDs.
