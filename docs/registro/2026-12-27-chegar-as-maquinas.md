# O personagem chega às máquinas de coleta

- **Quem:** Claude
- **Situação:** pronto (v319)
- **Objetivo:** ao tocar para coletar, aparecia "Não foi possível chegar até Coletor de cogumelos" (ou Casa de tosquia), mesmo com o personagem solto
- **Arquivos:** `src/main.js`, `src/game/farm.js`
- **O que mudou:**
  - Os animais contavam como parede. Quando eles fechavam a passagem até a máquina, ou ficavam em volta do personagem, não havia caminho. Agora, sem outro caminho, o personagem passa pelos animais (`groundAmongHerd`), sem parar em cima de nenhum.
  - Se nem assim há um espaço livre ao lado, ele recolhe do lugar mais perto a que consegue chegar (`nearestReach`). Vale para máquinas, prédios, árvores, resfriador, obras e animais.
  - Em uma fila de tarefas, o lugar de onde recolher é escolhido de novo na vez de cada uma.
  - Nenhum campo novo em `state`.
- **Decisões:**
  - Dar a volta continua preferido: `CROWD_COST` só conta na segunda procura, quando não há caminho livre.
  - Ninguém atravessa cerca de madeira, construção ou enfeite. Em um cercado sem porteira, a máquina é recolhida pelo lado de fora.
  - O cachorro e o gato (`avoid` em `landRoute`) continuam sem passar pelos animais.
  - Plantadeira, colheitadeira e canteiros ainda avisam quando uma cerca sem porteira ou objetos fecham tudo.
- **Testado:** em Chromium, tamanho de celular. Com as duas máquinas cercadas de porcos, a versão antiga mostrou o aviso nas duas e a nova recolheu das duas, pelo toque. Em 1.200 fazendas sorteadas, nenhuma ficou sem caminho e nenhum objeto foi atravessado (antes, 315 falhavam). Também a fila com três máquinas e o resfriador, a máquina em cercado sem porteira, a volta do píer, colher, plantar e abrir a Loja. Não testado: a fazenda do próprio Douglas, Safari e aparelho de verdade.
- **O que falta:** nada
