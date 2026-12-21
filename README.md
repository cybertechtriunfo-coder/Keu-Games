# Keu-Games

Plataforma de jogos retrô e modernos direto no navegador.

## Recursos incluídos
- Interface responsiva para celular e computador.
- Biblioteca com pesquisa, filtro por plataforma e favoritos.
- Cartões de jogos com capa, descrição, categoria e destaque.
- Detalhes do jogo e abertura do link de origem.
- Painel administrativo privado para cadastrar, editar e excluir jogos.
- API Cloudflare Worker e estrutura de banco D1.

## Segurança
A senha administrativa e o segredo de sessão são secrets do Worker. Não coloque credenciais no frontend nem no repositório.

## Configuração Cloudflare
1. Crie um banco D1 chamado `keu-games`.
2. Execute `database/schema.sql` no banco.
3. Atualize `database_id` em `wrangler.toml`.
4. Configure os secrets `ADMIN_PASSWORD` e `SESSION_SECRET` no Worker.
5. Configure `VITE_API_URL` com a URL da API antes de compilar o frontend.
6. Publique o Worker e depois o diretório `dist` no Cloudflare Pages.

## Desenvolvimento
```bash
npm install
npm run dev
```

O projeto não contém ROMs, BIOS nem arquivos de jogos. Cadastre somente links que você tenha autorização para disponibilizar. Alguns sites bloqueiam incorporação e precisarão abrir externamente.

Keu-Games é independente dos projetos KeuMusic e Keu-Game-Boy.