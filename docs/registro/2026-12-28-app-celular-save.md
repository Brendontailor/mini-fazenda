# App no celular e save entre aparelhos

- **Quem:** James, para o Brendon
- **Situação:** pronto nesta versão; instalação no celular depende do link publicado
- **Objetivo:** itens 14 e 15 escolhidos pelo Brendon
- **Arquivos:** `manifest.json`, `assets/icone-*.png`, `service-worker.js`,
  `src/ui/opening.js`, `src/ui/saveTransfer.js`, `src/main.js`, `index.html`,
  `styles/game.css`, `README.md`, `docs/ULTIMA-VERSAO.md`
- **O que mudou:** ícones 180/192/512/maskable com a mesma arte caprichada do
  PC, PWA standalone com caminhos relativos, botão Instalar app e explicações
  em Mais; enviar/receber fazenda por código comprimido com conferência,
  link quando cabe, compartilhar ou arquivo, com confirmação e backup
  automático local antes de trocar. Sem campo novo em `state`.
- **Decisões:** fazenda grande demais para QR/link não promete QR: a tela
  manda usar compartilhar, código copiado ou arquivo. O arquivo único
  (`file://`) avisa que não instala no celular.
- **Testado:** Chromium celular emulado 390x844 e desktop 1280x800 servindo
  os arquivos do repo: manifesto standalone, ícones 200, seção Instalar
  visível com botão; enviar gerou código, código errado foi recusado sem
  mudar as 111 moedas, código válido mostrou nível 7/4321 moedas/2 canteiros,
  importou trigo e milho e guardou backup de 111 moedas/nível 2. Arquivo
  único aberto por `file://`, JOGAR clicado, aviso de instalação presente,
  zero erro de console. O service worker não registrou no Chromium isolado
  de teste (sem rede para buscar o script); os 252 arquivos do `APP_SHELL`
  foram conferidos existentes e a sintaxe validada.
- **O que falta:** publicar (push/GitHub Pages) e o Brendon instalar no
  celular real pelo link; conferir offline e o ícone na tela inicial lá.
