# Funcionalidades — versão modificada do Brendon

Jogo de fazenda isométrico para navegador (computador e celular), inspirado na
Mini Fazenda do Orkut. Sem conta e sem login: o progresso fica no aparelho.

## Fazenda
- Plantar, regar (a chuva rega), colher e vender; onze sementes e seis árvores frutíferas.
- Animais: vaca, boi, bezerro, ovelha, cabra, porco, pato, cavalo, galinha, cachorro e gato.
- Bebês: galinha choca e os pintinhos seguem a mãe; bezerro segue a vaca; patinhos seguem a pata e crescem.
- Construções em etapas, casa com cozinha, celeiro, moinho, fábrica, estufa, silo, resfriador e coletores automáticos.
- Plantadeira e colheitadeira dirigidas pelo personagem.
- Lago com pesca, patos nadando e ponte.

## Menus e telas
- MiniLoja em oito abas (Animais, Sementes, Árvores, Construir, Produção, Enfeites, Terreno e Roupas), Pedidos, Depósito e Mais, todos no mesmo sistema visual de madeira, creme e laranja.
- Cards grandes com desenho em destaque, nome legível e botão oval de comprar.
- Ícones em desenho caprichado em barra inferior, botões laterais, HUD e abas.
- Tutorial de balões na primeira vez, pulável e reabrível em Mais → Como jogar.
- Tela cheia com um clique; zoom e câmera lembram onde você deixou.

## Vida no cenário
- Tela inicial viva, sempre de dia, com botão JOGAR real: personagem acenando, nuvens andando, borboleta, pólen e micro-movimentos.
- Personagem e vendedor viajante em desenho animado, andando com movimento suave.
- Vento balançando árvores e plantas, água do lago mexendo, câmera com inércia.
- Profundidade corrigida: lobo e ratinho passam atrás das casas; nenhuma árvore cobre telhado.
- Dia, noite e chuva com ambiente próprio; estações do ano pela data real (Mais → Estação do ano).
- Festas: festa junina, Natal e Páscoa com enfeites e missão da época.
- Vizinhos Dona Rosa, Seu Nélson e Bia: visitar, ajudar espantando corvos, colher para eles e presente diário.
- Missões com história em capítulos, em balãozinho curto.

## Som
- Só sons e músicas prontos e licenciados, nenhum criado para esta versão.
- Músicas de fazendinha em rotação, com descanso e ambiente entre as faixas.
- Efeitos para ações, animais, máquinas trabalhando, passo na grama, abrir/fechar menus, erro e missão completa.
- Volumes separados de música, sons e ambiente em Mais → Som, salvos no aparelho.
- Créditos completos em `assets/sons/CREDITOS.txt`.

## Progresso
- Save automático no `localStorage` do navegador, chave `mini-fazenda-save-v1`.
- Mais → Cópia da fazenda: baixar uma cópia do save e restaurar com confirmação; arquivo inválido é recusado sem perder nada.
- Aviso discreto de que o save fica só neste aparelho.

## Atalhos de teclado
- Espaço: ação · M: MiniLoja · P: Pedidos · D: Depósito · F: Fazenda
- Esc: fechar · +/−: zoom · C: centralizar a câmera
