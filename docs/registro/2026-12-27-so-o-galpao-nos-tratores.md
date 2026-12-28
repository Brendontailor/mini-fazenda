# Só o galpão cobre os tratores

- **Quem:** Claude
- **Situação:** pronto
- **Objetivo:** o Douglas viu que a cobertura automática da plantadeira usava o telheiro das vacas. Ele quer que valha só o Galpão dos tratores.
- **Arquivos:** `src/game/farm.js`
- **O que mudou:** a plantadeira não ganha mais um telheiro sozinha, parada ou trabalhando. O telheiro continua na Loja, para os animais, e o galpão continua igual. Nada muda em `state`.
- **Decisões:** fora do galpão, a plantadeira fica descoberta, como a colheitadeira já ficava. É de propósito: não ponha o abrigo automático de volta.
- **Testado:** em Chromium, no tamanho de iPhone 13 e de computador, já com a correção do pull request 156: plantadeira parada e trabalhando fora do galpão, colheitadeira no galpão e vaca no telheiro. Não foi testado no Safari.
- **O que falta:** nada, depois do número novo no `service-worker.js`.
