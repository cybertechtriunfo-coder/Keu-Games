# KeuGames AdBlock

Extensão experimental baseada no projeto open source [Ghostery Adblocker](https://github.com/ghostery/adblocker), compatível com filtros EasyList/uBlock Origin. Licença do mecanismo: MPL-2.0.

## Por que é uma extensão?

O KeuGames é um site. Por segurança do navegador, uma página não pode interceptar todas as requisições feitas por um iframe de outro domínio. Isso exige permissão de extensão do navegador ou um navegador próprio. Um iframe/proxy simples não reproduz o bloqueio de rede do Brave.

Esta extensão instala o mecanismo de filtragem no navegador e pode bloquear anúncios e rastreadores nas páginas dos jogos abertas pelo KeuGames, dentro das APIs permitidas pelo navegador.

## Compilar

Requer Node.js 20+.

```sh
cd adblock-extension
npm install
npm run build
```

O bundle será gerado em `dist/background.js`. Copie `manifest.json` para `dist/manifest.json` antes de carregar a pasta como extensão não empacotada em um navegador compatível.

## Limitações importantes

- Compatibilidade varia entre Chrome, Firefox, Android e versões do navegador; Manifest V3 restringe algumas formas de bloqueio de rede.
- Não promete remover 100% dos anúncios. Anúncios servidos pelo mesmo domínio do jogo, anúncios dentro do vídeo/jogo e conteúdo integrado podem não ser bloqueados.
- Alguns jogos podem depender de domínios ou scripts que filtros bloqueiam; nesse caso, desative a extensão para aquele teste.
- A extensão não modifica, copia ou hospeda os jogos; ela filtra requisições no navegador do visitante.

## Projeto de origem

- Ghostery Adblocker: https://github.com/ghostery/adblocker
- Pacote WebExtension: https://www.npmjs.com/package/@ghostery/adblocker-webextension
