# RaulFlix

Tracker pessoal de filmes para dois perfis (**Nicolas** e **Ester**), inspirado no Letterboxd.

## Stack

- **Next.js 16** (App Router) + TypeScript
- **Tailwind CSS v4**
- **Prisma** + **PostgreSQL (Neon)**
- **TMDB API** para busca automática de filmes

## Funcionalidades (MVP)

- Login separado por conta: Nicolas (admin) e Ester
- Passkeys separadas por conta
- Dois perfis fixos: Nicolas e Ester
- Busca de filmes pela API do TMDB
- Cadastro de filme com avaliações separadas por perfil
- Nota decimal de **0 a 10** (passo 0.5), review opcional, data assistida, favorito
- Marcação **"Vimos juntos"**
- Watchlist por perfil
- Top 10 manual por perfil
- Edição de perfil com bio, foto e cor de destaque extraída da imagem
- Tags compartilhadas (ex.: Comfort Movie, Chorei, Cinema)
- Dashboard, histórico, estatísticas e configurações
- UI mobile-first com animações

## Configuração

1. Instale dependências:

```bash
npm install
```

2. Copie o arquivo de ambiente:

```bash
cp .env.example .env
```

3. Preencha o `.env`:

- `DATABASE_URL` / `DATABASE_URL_UNPOOLED`: conexão do Neon
- `APP_PASSWORD`: senha da conta do Nicolas (admin)
- `ESTER_PASSWORD`: senha exclusiva da conta da Ester
- `SESSION_SECRET`: segredo longo aleatório (32+ chars)
- `TMDB_API_KEY`: chave da API do TMDB (v3)

4. Gere o client do Prisma e aplique o schema ao banco de desenvolvimento:

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

5. Rode em desenvolvimento:

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

> Antes de executar `npm run db:push`, confirme que as duas URLs do banco apontam para um banco de desenvolvimento isolado. O comando altera o schema do banco configurado.

Cada conta mantém seus próprios registros e passkeys. A Ester pode consultar os dados do Nicolas, mas só altera os dados dela.

## Deploy na Vercel

Antes do primeiro deploy desta versão, execute uma vez o SQL em `prisma/manual-migrations/20261211_add_passkey_profile.sql` no Neon de produção. Ele adiciona a conta associada às passkeys existentes sem removê-las; credenciais antigas ficam com Nicolas. Não execute a migração em um banco diferente do que será usado pela aplicação.

Configure estas variáveis no projeto Vercel:

- `DATABASE_URL` e `DATABASE_URL_UNPOOLED`
- `APP_PASSWORD` ou `APP_PASSWORD_SHA256` para Nicolas
- `ESTER_PASSWORD` para Ester
- `SESSION_SECRET` ou `AUTH_SECRET`
- `TMDB_API_KEY`
- `APP_URL` com a URL pública da aplicação
- Opcional: `WEBAUTHN_ORIGIN` e `WEBAUTHN_RP_ID` com o domínio HTTPS público

O build da Vercel já executa `prisma generate` antes de `next build`. Depois do deploy, entre com a senha de cada conta e cadastre a passkey em **Configurações**. A passkey atual do Nicolas permanece válida.

## Scripts

- `npm run dev` — desenvolvimento
- `npm run build` — build de produção
- `npm run start` — inicia produção
- `npm run db:push` — aplica schema no banco
- `npm run db:seed` — cria perfis/tags padrão
- `npm run db:studio` — Prisma Studio

## Rotina de manutenção

Para cada mudança, trabalhe em uma branch e teste no localhost usando um banco de desenvolvimento separado. Confira os fluxos afetados e rode `npm run build`; depois envie a branch para a Vercel criar um Preview. Revise o Preview e os logs da Vercel antes de promover a mudança para produção.

Para alterações de banco, aplique primeiro no banco de desenvolvimento e confira se os dados existentes continuam corretos. Antes de mexer no banco de produção, faça uma cópia/backup e use o SQL versionado em `prisma/manual-migrations/`. Evite `npm run db:push` contra produção sem revisar exatamente as alterações propostas.

De tempos em tempos, revise os logs de erros da Vercel, confirme que o app abre e que login, cadastro de filmes e perfis continuam funcionando. Atualize dependências em mudanças pequenas, revise o `package-lock.json` e faça um Preview antes do deploy. Nunca envie `.env`, senhas ou chaves para o Git; mantenha as variáveis de produção nas configurações da Vercel.

## Segurança

- Senha e segredo de sessão ficam apenas no servidor (`.env`).
- Sessão assinada com HMAC em cookie `HttpOnly`, `SameSite=Lax`, `Secure` em produção.
- Middleware protege as rotas da aplicação.
- Integração TMDB feita no servidor (chave não exposta ao cliente).

## Estrutura

- `prisma/schema.prisma` — modelo de dados
- `src/app` — rotas (App Router)
- `src/components` — componentes de UI
- `src/lib` — auth, db, tmdb, utilitários
- `docs/PLANEJAMENTO.md` — planejamento do produto
