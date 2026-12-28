# A trava no computador era o brilho da água do lago

- **Quem:** Claude
- **Situação:** publicado na v318
- **Objetivo:** depois da v317 o Douglas disse que o gráfico ficou ruim e que ainda trava no computador. Devolver a nitidez e tirar o peso de verdade.
- **Arquivos:** `src/game/lake.js`, `src/game/farm.js`, `src/game/plants.js`, `src/game/pace.js`, `src/game/sheet.js`, `src/game/farmer3d.js`

## A causa
O relatório de erro mostrou uma placa de vídeo forte, a imagem já na metade da definição e, mesmo assim, 278 ms por desenho. O brilho da água usava `createPattern` com `setTransform` a cada quadro. No Chrome do computador, com aceleração gráfica, isso faz o desenho parar no meio e esperar a placa. Diminuir a definição (v316 e v317) não mexia nisso e só deixava a imagem feia.

**Não volte a usar `createPattern` em algo desenhado a cada quadro.**

## O que mudou
- `lake.js`: o véu de luz é repetido uma vez em uma imagem pronta, e cada quadro recorta um pedaço dela. O movimento e as cores são os mesmos.
- Nitidez de volta no computador: imagens e texturas inteiras (só tela de toque usa as menores), teto de pontos igual ao de antes da v316, e a definição automática nunca desce de 0,76 (descia até 0,5).
- `farm.js`: a terra de cada canteiro e as peças da cerca de madeira são desenhadas uma vez e reaproveitadas (`drawSprite`). Canteiros, plantas e cercas fora da tela não são desenhados.
- `plants.js`: o brilho das plantas prontas também é uma imagem pronta.

## O que foi testado
- Chrome com canvas acelerado (placa imitada pelo processador), 1920×1080, fazenda cheia, definição inteira: cada desenho levou cerca de 6 ms; voltando só o brilho antigo da água, cerca de 205 ms.
- Imagens comparadas com as da v315, de dia, de noite, com chuva e no tamanho de celular: aparência igual.
- Colher, plantar e abrir a Loja, no tamanho de computador e de celular; visita a um amigo no de computador.

- No computador do Douglas (Chrome, RTX 4060 Ti, 1920×911), com a fazenda cheia de teste: 60 quadros por segundo com a definição inteira e 2,6 ms por desenho. Só com o brilho antigo da água, 28,9 ms e 34 quadros por segundo.
- Os 278 ms do relatório foram medidos com o menu aberto, de onde ele é copiado. No Chrome daqui, com o menu aberto, a v317 levava de 450 a 520 ms por desenho e esta versão leva de 4 a 5 ms.

## O que falta
- Safari e Firefox não foram testados.
