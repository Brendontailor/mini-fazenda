# Vendedor em desenho, estações, festas, vizinhos e historinha

- **Quem:** James (a pedido do Brendon, frente A)
- **Situação:** pronto no ramo, sem publicar
- **Objetivo:** vendedor viajante cabeçudo em desenho com andar; abertura de celular
  retrato em composição própria; arrasto leve em celular fraco; câmera deslizando
  ao sair dos modos; lobo rebalanceado; estações pela data real; festa junina,
  Natal e Páscoa com enfeites e missão; vizinhos visitáveis com presente; missões
  com história em balãozinho; pintinhos chocando e bezerro atrás da mãe.
- **Arquivos:** `assets/vendedor.webp` (atlas novo 6×4), `assets/abertura-celular.webp`,
  `src/game/trader.js`, `src/game/seasonFx.js`, `src/game/farm.js`, `src/game/coop.js`,
  `src/game/critters.js`, `src/game/stroll.js`, `src/systems/seasons.js`,
  `src/systems/story.js`, `src/systems/neighbors.js`, `src/systems/dangers.js`,
  `src/ui/storyBalloon.js`, `src/ui/neighborsPanel.js`, `src/main.js`, `src/config.js`,
  `index.html`, `styles/game.css`, `service-worker.js` (só a lista, sem número novo).
- **O que mudou:** campos novos e opcionais em `state`: `story` (capítulo da
  historinha e missão da festa), `neighbors` (ajuda/presente do dia) e, no
  galinheiro, `hatchAt`/`chicks`/`chicksGrowAt`/`chicksRest`. Save antigo sem eles
  começa do zero nesses pontos, sem perder nada. Lobo: ronda a 2,15 espaços/s,
  22 s até o prejuízo, aviso de mais longe, cachorro espanta a 1,9 e galinhas
  assustadas por 3 min. Para conferir fora de época: `?estacao=inverno`,
  `?evento=natal` (junina/pascoa/nenhum também valem), sem cheat visível.
- **Decisões:** estações do hemisfério sul; a escolha do menu Mais fica neste
  aparelho (`mini-fazenda-estacao-v1`), fora do progresso. Céu/sol/nuvens viraram
  imagem pronta com sobra, como a paisagem, e a definição do celular fraco reage
  em 12 quadros (mínimo 0,5) e volta quando sobra fôlego. Pintinho que não cabe
  no galinheiro ao crescer é vendido por 25 moedas.
- **Testado:** Chromium simulando celular 390×844 e computador 1280×800, arquivo
  único local: abertura, JOGAR, plantar contando na historinha, estações e festas
  por parâmetro, vendedor, vizinhos (presente, visita e colheita), FPS do arrasto
  normal e com CPU estrangulada 4×, `node --check` nos JS alterados e testes de
  regra em Node (datas, Páscoa, historinha, presente, chocagem). Prints em
  `provas/tudo-a-*.png` fora do repositório.
- **O que falta:** publicar (número novo no `service-worker.js` é da coordenação),
  conferir no aparelho de verdade e o som/save/conforto da frente B.
