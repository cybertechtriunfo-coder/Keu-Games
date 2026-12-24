# KeuGames AdBlock

Extensão experimental baseada no projeto open source [Ghostery Adblocker](https://github.com/ghostery/adblocker), compatível com filtros EasyList/uBlock Origin. Licença do mecanismo: MPL-2.0.

## Por que é uma extensão?

O KeuGames é um site. Por segurança, uma página não pode interceptar todas as requisições feitas por um iframe de outro domínio. Isso exige uma extensão do navegador ou um navegador próprio. Um iframe/proxy simples não reproduz o bloqueio de rede do Brave.

Esta versão usa as APIs de bloqueio de requisições de WebExtension (Manifest V2), por isso o alvo inicial é **Firefox e navegadores que ainda suportem Manifest V2 e `webRequestBlocking`**. Não é compatível com Chrome moderno que removeu o bloqueio MV2. O suporte no Firefox para Android depende da instalação da extensão nesse navegador.

## Compilar

Requer Node.js 20+.

```sh
cd adblock-extension
npm install
npm run build
cp manifest.json dist/manifest.json
```

Depois carregue a pasta `dist` como extensão temporária/não empacotada em um navegador compatível. O bundle fica em `dist/background.js`.

## Limitações importantes

- Não promete remover 100% dos anúncios. Anúncios servidos pelo próprio domínio do jogo, anúncios dentro do vídeo/jogo e conteúdo integrado podem continuar aparecendo.
- Esta primeira versão bloqueia requisições de rede; ainda não inclui os filtros cosméticos/scripts de conteúdo do Ghostery.
- Alguns jogos podem depender de domínios ou scripts que os filtros bloqueiam; desative a extensão para testar quando um jogo parar de carregar.
- A extensão não modifica, copia ou hospeda os jogos; filtra requisições no navegador do visitante.

## Projeto de origem

- Ghostery Adblocker: https://github.com/ghostery/adblocker
- Pacote WebExtension: https://www.npmjs.com/package/@ghostery/adblocker-webextension
