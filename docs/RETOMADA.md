# Retomada

Ponto de partida para quem vai continuar o jogo, Claude ou ChatGPT. As regras de trabalho estão em [`AGENTS.md`](../AGENTS.md).

- **Jogo publicado:** https://mini-fazenda.pages.dev, a partir da `main`.
- **Versão:** o número em `CACHE_NAME`, na primeira linha de `service-worker.js`.
- **Em andamento agora:** os [pull requests abertos](https://github.com/DouglasOliveiraPicouto/mini-fazenda/pulls). Não há lista aqui, para ela não ficar velha.
- **O que o jogo já tem:** [`README.md`](../README.md).

## Últimas mudanças
A mais nova em cima, uma linha por trabalho, até 15. Os detalhes ficam em [`registro/`](registro/) e, até a v290, também no [registro antigo](REGISTRO_DE_ALTERACOES.md).

| Data | Quem | O que mudou | Onde mexeu |
|---|---|---|---|
| 28/12/2026 | James | [App no celular e save entre aparelhos](registro/2026-12-28-app-celular-save.md) | `manifest.json`, `service-worker.js`, `ui/opening.js`, `ui/saveTransfer.js`, `main.js`, `index.html` |
| 28/12/2026 | James | [Vendedor em desenho, estações, festas, vizinhos e historinha](registro/2026-12-28-vendedor-estacoes-vizinhos.md) | `game/trader.js`, `game/seasonFx.js`, `systems/seasons.js`, `systems/story.js`, `systems/neighbors.js`, `main.js` |
| 27/12/2026 | Claude | [O personagem chega às máquinas de coleta mesmo com animais no caminho (v319)](registro/2026-12-27-chegar-as-maquinas.md) | `main.js`, `game/farm.js` |
| 27/12/2026 | Claude | [Só o galpão cobre os tratores: a plantadeira não ganha mais o telheiro das vacas (v318)](registro/2026-12-27-so-o-galpao-nos-tratores.md) | `game/farm.js` |
| 27/12/2026 | Claude | [A trava no computador era o brilho da água do lago; nitidez de volta (v318)](registro/2026-12-27-desenhos-prontos-no-computador.md) | `game/lake.js`, `game/farm.js`, `game/plants.js`, `game/pace.js`, `game/sheet.js`, `game/farmer3d.js` |
| 27/12/2026 | Claude | [Visita com uma fazenda só, ritmo melhor no computador e versão no menu Mais (v317)](registro/2026-12-27-visita-e-ritmo-no-computador.md) | `ui/visitView.js`, `game/pace.js`, `game/farm.js`, `main.js`, `index.html`, `game.css` |
| 26/12/2026 | Claude | [Jogo leve no computador: ritmo do desenho, arrastar e zoom (v316)](registro/2026-12-26-travamento-no-computador.md) | `game/pace.js`, `game/farm.js`, `game/sheet.js`, `game/sky.js`, `game/farmer3d.js`, `main.js`, `game.css` |
| 26/12/2026 | Claude | [Tarjetinha dos itens e do resfriador, com desenho, barra e botões organizados (v315)](registro/2026-12-26-tarjetinha-das-maquinas.md) | `ui/itemCard.js`, `ui/shop.js`, `main.js`, `index.html`, `game.css` |
| 26/12/2026 | Claude | [Botão Mover no resfriador (v314)](registro/2026-12-26-mover-resfriador.md) | `main.js`, `game/farm.js`, `game/garage.js`, `index.html` |
| 26/12/2026 | Claude | [Armazém separado por tipo (v313)](registro/2026-12-26-armazem-organizado.md) | `ui/warehouse.js`, `ui/interface.js`, `main.js`, `index.html`, `game.css` |
| 24/12/2026 | Claude | [Barriga da vaca prenhe cresce aos poucos (v312)](registro/2026-12-24-barriga-crescendo.md) | `game/animals.js`, `assets/vaca-prenhe-*.webp` |
| 24/12/2026 | Claude | [Balde de leite de volta ao balão da vaca (v311)](registro/2026-12-24-balde-da-vaca.md) | `assets/vaca-sprites.webp` |
| 24/12/2026 | Claude | [Cachorro e gato saem da frente da plantadeira e da colheitadeira (v310)](registro/2026-12-24-sair-da-frente-das-maquinas.md) | `game/dodge.js`, `game/pet.js`, `game/machines.js`, `game/farm.js` |
| 24/12/2026 | Claude | [Galpão dos tratores, com vaga para as duas máquinas (v309)](registro/2026-12-24-galpao-dos-tratores.md) | `game/garage.js`, `game/items.js`, `game/farm.js`, `game/machines.js`, `main.js`, `config.js`, `ui/shop.js` |
| 24/12/2026 | Claude | [Vaca mais fina e barriga de prenhe (v308)](registro/2026-12-24-vaca-fina-e-prenhe.md) | só imagens: `assets/vaca-*.webp`, `assets/loja.webp`, `assets/loja-vaca-bezerro.webp` |
| 24/12/2026 | ChatGPT | [Abrigo automático da plantadeira](registro/2026-12-24-abrigo-plantadeira.md) | `game/farm.js` |

## O que falta terminar
- As novidades foram testadas em Chromium simulando celular. O Douglas confirmou em 24/12/2026 que a v299 abre bem no iPhone dele. As outras novidades ainda não foram conferidas uma a uma no Safari.
- A trava no computador vinha do `createPattern` do lago, refeito a cada quadro (não volte a usá-lo assim). No computador do Douglas a correção rodou a 60 quadros por segundo; falta conferir no Safari e no Firefox.

## Próximas ideias
Pedidas pelo Douglas, para depois:
- Estações do ano, planta gigante, aquário e bônus no nublado e na tempestade.
- Natal de 2027, para começar no início de dezembro: pinheiro enfeitado, luzinhas na cerca, gorro nos personagens e um presente para abrir no dia 25.

Sugeridas, sem resposta dele ainda (não comece sem perguntar):
- Novidades depois do nível 15, como trator e mais plantas.
- Presentear amigos na visita.
- Moinho e poço construídos por etapas.
- Outras festas do ano: festa junina e Páscoa.

Antes de abrir para o público:
- Tirar as Ferramentas de teste do menu Mais.
- Acertar preços e ganho de moedas.
