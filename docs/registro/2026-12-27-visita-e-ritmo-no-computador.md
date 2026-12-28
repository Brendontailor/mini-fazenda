# Visita e ritmo do jogo no computador

- **Quem:** Claude
- **Situação:** publicado (v317), falta o Douglas e o colega conferirem
- **Objetivo:** um colega do Douglas testou no computador e o jogo continua travando, e a visita a um amigo trava muito. Conferir e corrigir.
- **Arquivos:** `src/game/pace.js`, `src/game/farm.js`, `src/ui/visitView.js`, `src/main.js`, `index.html` e `styles/game.css`
- **O que foi achado:**
  - Na visita, a fazenda de quem joga continuava sendo desenhada atrás da do amigo, com o mesmo personagem 3D. Eram dois jogos ao mesmo tempo, no celular também.
  - A medida de lentidão da v316 tinha uma falha: se todos os quadros atrasavam por igual, como pode acontecer com uma placa de vídeo fraca, ela achava que era o limite de bateria do navegador e não aliviava nada.
  - Quem já tinha o jogo guardado passava a primeira abertura inteira na versão antiga, sem nenhum aviso. Pode ter sido o caso do colega; não foi possível confirmar.
- **O que mudou:**
  - Durante a visita só a fazenda do amigo é desenhada (`sleep` e `wake`). A definição que o computador aguenta vale nas duas.
  - `Pace` baixa a definição sempre que a média passa de 21,5 ms por quadro, e mede em no máximo 1,5 segundo quando está tudo muito lento. Se os quadros ficam em 30 por segundo exatos mesmo na menor definição, é o navegador que segura, e a definição volta.
  - No computador: limite de 2,4 milhões de pontos (era 3,2), personagem 3D refeito no máximo a cada 30 ms e fazenda quase parada atrás de uma janela aberta.
  - No fim do menu Mais aparece a versão. Quando chega outra, um aviso conta e surge o botão "Atualizar o jogo", que salva e recarrega. O relatório de problema traz `version`.
  - Nada mudou em `state` nem no progresso salvo.
- **Decisões:** enquanto a pessoa visita, os perigos e os bichos da própria fazenda ficam parados na tela, porque eles andam junto com o desenho. O tempo das plantas e da produção continua contando.
- **Medidas (Chromium sem placa de vídeo, fazenda cheia dos dois lados, antes → agora), na visita:** computador em 1920 × 1080, de 31 para 58 quadros por segundo; celular simulado, de 15 para 35.
- **Testado:** em Chromium, computador e celular simulados: visitar e voltar, colher, plantar e abrir a Loja. No computador, também andar, arrastar, zoom e a troca de versão pelo botão. Em Node, o `Pace` com 50, 60 e 144 Hz, bateria, placa fraca, máquina muito lenta e engasgos. **Não testado:** computador com placa de vídeo, o do Douglas e o do colega, celular de verdade, Safari, Firefox e colher na visita com contas reais.
- **O que falta:** o Douglas e o colega conferirem nos computadores deles. Se ainda travar, pedir o relatório de problema de quem viu e olhar `version` e `drawing`.
