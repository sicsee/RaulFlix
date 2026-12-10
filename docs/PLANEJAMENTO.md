# RaulFlix — Documentação de Planejamento

> Documento base para alinhamento e implementação do projeto.
> Status: **planejamento aprovado para MVP**.

## 1. Visão geral

**RaulFlix** é um web app pessoal para rastrear filmes assistidos, inspirado no Letterboxd, com foco em uso **mobile-first** e acesso fácil por qualquer dispositivo.

O projeto é pensado para **2 perfis fixos**:
- **Nicolas**
- **Ester**

Cada filme pode ter **reviews separados por perfil** (nota + texto opcional), no mesmo filme.

---

## 2. Objetivos do produto

- Registrar filmes assistidos de forma rápida.
- Permitir que Nicolas e Ester avaliem o mesmo filme de forma independente.
- Facilitar uso no celular (mobile-first).
- Permitir hospedagem na **Vercel** com dados persistentes online.
- Ter experiência visual agradável, com tema azul e **animações essenciais**.
- Manter o projeto pessoal, mas com **proteção por senha** e implementação segura.

---

## 3. Decisões já confirmadas

| Tema | Decisão |
|---|---|
| Nome | RaulFlix |
| Tipo | Web app (tracker de filmes) |
| Uso | Pessoal, 2 perfis fixos (Nicolas e Ester) |
| Plataforma | Hospedado na Vercel (acesso por vários dispositivos) |
| Mobile-first | Sim, essencial |
| Idioma | PT-BR + EN (toggle em Configurações) |
| Tema/identidade | Azul como cor principal; mascote cachorro marrom (arte final será adicionada depois) |
| Animações | Essenciais (transições, microinterações, carregamentos) |
| Busca de filmes | Automática (TMDB) |
| Persistência | Banco online (recomendado: Neon Postgres) |
| Segurança | Senha de acesso (simples, mas com implementação segura) |
| Watchlist | Sim |
| Página de detalhes | Sim |
| Nota | Escala **0–10** com **decimal** (ex.: 8.5) |
| Data | Ao adicionar, preencher com data do dia (editável) |
| Tags | Pré-definidas (lista padrão definida no sistema/configuração) |
| Favorito | Por perfil (não geral) |
| Texto do review | Opcional |
| Quem avalia | Pode adicionar para Ambos, só Nicolas ou só Ester |
| Ambos | Significa que viram juntos; cria reviews para os dois no mesmo filme |
| Edição posterior | Um perfil pode completar o review depois |
| Ordenação padrão | Mais recente |
| Estatísticas | Sim (ver seção 10) |
| Top 10 | Sim, **manual** |
| Importar/exportar | Não (MVP) |

---

## 4. Escopo do MVP

### 4.1 Incluído no MVP
- Login por senha (tela de acesso).
- Home com lista de filmes assistidos (cards com pôster).
- Busca automática de filmes (TMDB) para cadastro.
- Cadastro de filme com seleção de alvo:
  - Ambos
  - Nicolas
  - Ester
- Registro por perfil:
  - nota (0–10 decimal)
  - texto opcional
  - data (default = hoje, editável)
  - favorito por perfil
- Página de detalhes do filme com:
  - dados do filme (TMDB)
  - review do Nicolas
  - review da Ester
  - tags
  - status watchlist/assistido
- Watchlist (por perfil, com opção Ambos/Nicolas/Ester).
- Marcar item da watchlist como assistido (convertendo para registro normal).
- Páginas de perfil:
  - Nicolas
  - Ester
  - lista dos filmes vistos por cada um + notas
- Configurações:
  - idioma PT/EN
  - personalização de perfil (nome de exibição, avatar, cor/tema do perfil, etc.)
  - gerenciamento de tags pré-definidas
- Estatísticas.
- Top 10 manual.
- UI mobile-first com animações.
- Deploy pronto para Vercel.

### 4.2 Fora do MVP (por enquanto)
- Importação/exportação de dados.
- Login multiusuário com contas separadas (OAuth/email).
- Comentários sociais / feed público.
- Upload de mídia além de avatar/capas básicas necessárias.
- Recomendações automáticas por IA.

---

## 5. Regras de negócio

### 5.1 Perfis
- Perfis fixos: `nicolas` e `ester`.
- Os perfis são fixos em identidade (IDs), mas **personalizáveis** (ex.: nome de exibição, avatar, cor/emoji).
- Cada perfil possui seus próprios dados de avaliação.

### 5.2 Filme e reviews
- Um filme pode existir no sistema com:
  - review só do Nicolas
  - review só da Ester
  - review dos dois
- **Nota e texto são por perfil**.
- O texto é opcional.
- A nota aceita decimal de 0 a 10 (passo de 0.5 ou 0.1 — definir na implementação; recomendação: **0.1** com input amigável).

### 5.3 Adicionar filme (fluxo)
Ao adicionar um filme:
1. Buscar filme no TMDB.
2. Selecionar destino: **Ambos / Nicolas / Ester**.
3. Preencher dados por perfil (conforme seleção):
   - nota (opcional no rascunho? recomendado permitir salvar mesmo sem nota, mas marcar como "sem nota")
   - texto (opcional)
   - data (default hoje, editável)
   - favorito
4. Salvar.

**Regra “Ambos”:**
- Interpretação: “vimos juntos”.
- O sistema cria/atualiza os registros dos dois perfis.
- A data padrão é a mesma (hoje), mas cada registro continua editável individualmente.

### 5.4 Watchlist
- Um item pode ser marcado para:
  - Ambos
  - Nicolas
  - Ester
- Cada perfil pode ter seu próprio estado de watchlist.
- Ao marcar como assistido:
  - o item vira registro assistido para o perfil selecionado
  - preserva dados já preenchidos
  - preenche data padrão com hoje (editável), se não houver

### 5.5 Favoritos
- Favorito é **por perfil**.
- O mesmo filme pode ser favorito para um perfil e não para o outro.

### 5.6 Tags
- Tags são **pré-definidas** (não livres no momento do cadastro).
- Deve existir uma lista padrão inicial (seed).
- Tags serão gerenciáveis em Configurações (CRUD simples) para evitar retrabalho no código.
- Tags são associadas ao filme (compartilhadas), não por perfil.

**Lista padrão inicial sugerida (ajustável):**
- Ação
- Comédia
- Drama
- Terror
- Romance
- Ficção científica
- Fantasia
- Animação
- Documentário
- Suspense
- Crime
- Família

### 5.7 Top 10
- Top 10 **manual**.
- Recomendação de implementação: **um Top 10 por perfil** (Nicolas e Ester), pois o projeto é centrado em dois perfis.
- O usuário pode ordenar manualmente os itens.

---

## 6. Arquitetura recomendada

### 6.1 Stack (recomendada)
- **Next.js (App Router)** + **TypeScript**
- **Tailwind CSS** para UI
- **Framer Motion** (animações)
- **Prisma** (ORM)
- **Postgres no Neon** (banco online)
- **TMDB API** (busca de filmes)
- **Auth simples própria** (senha + sessão assinada em cookie HttpOnly)
- Deploy na **Vercel**

### 6.2 Por que essa stack
- Funciona muito bem na Vercel.
- Mobile-first fácil de implementar com Tailwind.
- Banco online resolve o requisito de “mobilidade” (mesmos dados em qualquer lugar).
- Prisma + Postgres dão segurança de schema e evolução do projeto.
- Next.js permite proteger rotas e ações no servidor (importante para a senha).

### 6.3 Neon: é uma curva grande?
**Não. A curva é baixa para este projeto.**

O que você precisa saber na prática:
- Criar uma conta no Neon
- Criar um banco (projeto)
- Copiar a `DATABASE_URL`
- Colar no `.env` local e nas variáveis da Vercel
- Rodar migrations do Prisma

Não exige administração avançada de banco para o MVP. O Neon é Postgres gerenciado (serverless), e a Vercel tem integração simples com esse fluxo.

**Resumo:** para um CRUD como o RaulFlix, a curva é pequena.

---

## 7. Segurança (senha simples, mas segura)

> Requisito do usuário: ter senha e proteção segura, mesmo sendo projeto simples.

### 7.1 Abordagem recomendada (MVP seguro)
- Uma senha de acesso do app (ex.: `APP_PASSWORD`) armazenada **somente no servidor** (env var).
- Um segredo de sessão (`AUTH_SECRET`) para assinar/criptografar cookie de sessão.
- Login via endpoint/server action no servidor:
  - valida senha com comparação **timing-safe**
  - aplica limite básico de tentativas (rate limit / atraso progressivo)
- Sessão em cookie:
  - `HttpOnly`
  - `Secure` em produção
  - `SameSite=Lax`
  - expiração definida (ex.: 7 dias)
- Middleware para proteger páginas privadas.
- Server Actions / Route Handlers validam sessão antes de qualquer mutação.

### 7.2 O que NÃO fazer
- Não guardar senha no código-fonte.
- Não validar senha só no frontend.
- Não armazenar sessão em `localStorage`.
- Não expor chaves/segredos no cliente.

### 7.3 Observação honesta
Uma senha única compartilhada é um modelo simples (adequado para uso pessoal). A segurança vem de:
- segredo forte
- validação no servidor
- cookie seguro
- HTTPS (Vercel)
- proteção das rotas de escrita

---

## 8. Modelo de dados (proposta)

## 8.1 Entidades principais

### `Profile`
Perfis fixos do sistema (Nicolas/Ester), com personalização.

Campos sugeridos:
- `id` (string/uuid ou slug fixo: `nicolas`, `ester`)
- `slug` (`nicolas` | `ester`) único
- `displayName`
- `avatarUrl` (nullable)
- `bio` (nullable, curto)
- `accentColor` (nullable)
- `languagePreference` (opcional; ou global em settings)
- `createdAt`, `updatedAt`

### `Movie`
Dados canônicos do filme (vindos do TMDB + cache local).

Campos sugeridos:
- `id` (cuid/uuid)
- `tmdbId` (único)
- `title`
- `originalTitle` (nullable)
- `overview` (nullable)
- `posterPath` (nullable)
- `backdropPath` (nullable)
- `releaseDate` (nullable)
- `year` (nullable/int)
- `runtime` (nullable)
- `originalLanguage` (nullable)
- `tmdbGenres` (json/string[]) opcional para cache
- `createdAt`, `updatedAt`

### `ProfileMovie` (tabela central)
Estado/review de um perfil para um filme.

Campos sugeridos:
- `id`
- `profileId` (FK -> Profile)
- `movieId` (FK -> Movie)
- `status` (`WATCHLIST` | `WATCHED`)
- `rating` (decimal 0-10, nullable)
- `reviewText` (nullable)
- `watchedDate` (date/datetime nullable)
- `isFavorite` (boolean default false)
- `createdAt`, `updatedAt`

Restrições:
- único por (`profileId`, `movieId`)

### `Tag`
Tags pré-definidas.

Campos sugeridos:
- `id`
- `name` (ex.: "Terror")
- `slug` (ex.: `terror`) único
- `color` (nullable)
- `isActive` (boolean)
- `sortOrder` (int)

### `MovieTag`
Relação N:N entre filme e tags (compartilhada).

Campos sugeridos:
- `movieId`
- `tagId`

Restrição:
- único por (`movieId`, `tagId`)

### `TopList`
Lista manual de Top 10 por perfil.

Campos sugeridos:
- `id`
- `profileId` (FK -> Profile)
- `title` (ex.: "Top 10")
- `createdAt`, `updatedAt`

### `TopListItem`
Itens ordenados do Top 10.

Campos sugeridos:
- `id`
- `topListId` (FK -> TopList)
- `movieId` (FK -> Movie)
- `position` (int)

Restrições:
- único por (`topListId`, `position`)
- único por (`topListId`, `movieId`)

### `AppSettings` (opcional, simples)
Configurações globais (ou usar tabela key/value).

Exemplos:
- idioma padrão da UI
- tags seed version
- flags simples

---

## 9. Fluxos principais (UX)

### 9.1 Adicionar filme assistido
1. Usuário clica em **Adicionar filme**
2. Busca por título (TMDB)
3. Seleciona o filme
4. Escolhe destino: **Ambos / Nicolas / Ester**
5. Preenche notas/reviews (por perfil selecionado)
6. Salva

### 9.2 Adicionar na watchlist
1. Busca/seleciona filme
2. Marca como **Watchlist**
3. Escolhe para quem (Ambos/Nicolas/Ester)
4. Salva

### 9.3 Converter watchlist -> assistido
- Botão “Marcar como assistido”
- Mantém filme e dados
- Muda status para assistido
- Preenche data padrão (hoje) se vazia

### 9.4 Página de detalhes do filme
Exibe:
- pôster, título, ano, sinopse, gêneros (TMDB)
- bloco **Nicolas** (nota, texto, data, favorito)
- bloco **Ester** (nota, texto, data, favorito)
- tags do filme
- ações rápidas (editar, favoritar, mover para watchlist/assistido)

### 9.5 Páginas por perfil
- `/nicolas` e `/ester` (ou rota dinâmica por slug)
- Mostrar filmes daquele perfil
- Destaque para nota do perfil
- Filtros locais (assistidos/watchlist/favoritos)

---

## 10. Estatísticas (MVP)

Painel com (mínimo):
- Total de filmes assistidos (geral)
- Total assistidos por perfil (Nicolas / Ester)
- Média de notas do Nicolas
- Média de notas da Ester
- Quantos filmes os dois viram
- Quantos filmes só Nicolas viu / só Ester viu
- Top tags/gêneros mais vistos
- Últimos assistidos
- Favoritos por perfil

Extras desejáveis (se couber no MVP):
- maior nota por perfil
- diferença média entre notas (Nicolas vs Ester)

---

## 11. Top 10 manual

### Requisito
- Top 10 manual (não automático por nota)

### Implementação sugerida
- Top 10 por perfil:
  - Top 10 do Nicolas
  - Top 10 da Ester
- Interface com reorder (arrastar e soltar no desktop / botões subir-descer no mobile)
- Limite de 10 itens (ou lista ordenada com destaque para os 10 primeiros; recomendado limitar a 10)

---

## 12. Configurações / Personalização

Seção necessária no app.

### 12.1 Configurações gerais
- Toggle de idioma: **PT-BR / EN**
- Tema/visual (futuro; MVP mantém azul padrão)
- Gerenciamento de tags pré-definidas

### 12.2 Personalização de perfil (Nicolas / Ester)
- Nome de exibição
- Avatar (upload ou URL; definir implementação)
- Cor/identidade do perfil (opcional)
- Frase/bio curta (opcional)

### 12.3 Segurança
- Troca de senha do app (futuro) / definida por env no MVP
- Botão de sair (logout)

---

## 13. UI/UX (Mobile-first + animações)

### 13.1 Diretrizes
- Mobile-first de verdade (navegação confortável no celular)
- Layout responsivo (celular → desktop)
- Tema escuro com base azul
- Cards com pôster em destaque
- Ações principais com poucos toques

### 13.2 Animações essenciais (obrigatórias no MVP)
- Transição de páginas/rotas
- Entrada/saída de modais e drawers
- Animação de lista/cards (stagger leve)
- Feedback de salvar/loading/sucesso
- Microinterações em botões (favoritar, nota, salvar)
- Skeleton/loading states

### 13.3 Identidade visual
- Cor principal: **azul**
- Mascote: **cachorro marrom** (arte será fornecida depois)
- Enquanto não houver logo final:
  - usar placeholder simples (ícone/ilustração temporária)

---

## 14. Integração TMDB (busca automática)

### 14.1 Uso previsto
- Buscar filmes por nome
- Obter detalhes:
  - título
  - título original
  - ano
  - sinopse
  - pôster/backdrop
  - gêneros
  - duração

### 14.2 Requisitos técnicos
- Chave de API em variável de ambiente (`TMDB_API_KEY`)
- Chamadas ao TMDB feitas no servidor (para não expor chave)
- Cache local no banco para filmes já adicionados (evitar dependência total da API)

### 14.3 Pendência
- Usuário ainda não possui a key TMDB.
- Projeto deve nascer preparado para funcionar assim que a key for adicionada.

---

## 15. Variáveis de ambiente (planejadas)

```env
# Banco (Neon)
DATABASE_URL=

# Auth
APP_PASSWORD=
AUTH_SECRET=

# TMDB
TMDB_API_KEY=
TMDB_API_BASE_URL=https://api.themoviedb.org/3

# App
NEXT_PUBLIC_APP_NAME=RaulFlix
```

**Notas:**
- `APP_PASSWORD` e `AUTH_SECRET` nunca devem ir para o cliente.
- Em produção, configurar tudo no painel da Vercel.

---

## 16. Estrutura sugerida do projeto (Next.js)

```txt
src/
  app/
    (auth)/login/
    (app)/
      page.tsx                # Home / assistidos
      watchlist/page.tsx
      movie/[id]/page.tsx
      profiles/[slug]/page.tsx
      stats/page.tsx
      top10/page.tsx
      settings/page.tsx
    api/                      # rotas internas (TMDB proxy, auth, etc.) se necessário
  components/
    ui/
    layout/
    movies/
    profiles/
    stats/
  lib/
    auth/
    db/
    tmdb/
    i18n/
    validators/
  server/
    actions/
    queries/
  prisma/
    schema.prisma
    seed.ts
  messages/ (ou dicionários PT/EN)
docs/
  PLANEJAMENTO.md
```

> Estrutura pode variar levemente na implementação, mas essa é a base recomendada.

---

## 17. Roadmap de implementação (sugestão)

### Fase 1 — Base do projeto
- Setup Next.js + TS + Tailwind
- Estrutura de layout mobile-first
- Tema azul e base de animações
- Configuração i18n (PT/EN)

### Fase 2 — Banco e autenticação
- Prisma + Neon
- Schema inicial + migrations
- Seed de perfis fixos (Nicolas/Ester) e tags padrão
- Login por senha + sessão segura + proteção de rotas

### Fase 3 — Filmes (core)
- Busca TMDB
- Cadastro de filme (Ambos/Nicolas/Ester)
- Reviews por perfil (nota decimal, texto, data, favorito)
- Página de detalhes

### Fase 4 — Watchlist, perfis e organização
- Watchlist por perfil
- Conversão watchlist -> assistido
- Páginas Nicolas/Ester
- Filtros e ordenação (mais recente padrão)

### Fase 5 — Configurações, stats e Top 10
- Configurações (idioma, personalização de perfil, tags)
- Estatísticas
- Top 10 manual por perfil

### Fase 6 — Polimento e deploy
- Ajustes de UX mobile
- Animações finais
- Estados vazios/erro/loading
- Deploy na Vercel

---

## 18. Pendências em aberto (para próxima etapa)

- [ ] Definir provedor do banco: **Neon** (recomendado) ou Supabase
- [ ] Criar chave do TMDB e configurar `TMDB_API_KEY`
- [ ] Definir senha inicial do app (`APP_PASSWORD`) e `AUTH_SECRET`
- [ ] Definir lista final de tags pré-definidas
- [ ] Definir logo/mascote (cachorro marrom) quando a arte estiver pronta
- [ ] Confirmar se o Top 10 será **por perfil** (recomendado) ou geral

---

## 19. Critérios de aceite do MVP

O MVP será considerado pronto quando:
- [ ] App roda localmente e está pronto para deploy na Vercel
- [ ] Login por senha protege o acesso
- [ ] É possível buscar filme via TMDB e cadastrar
- [ ] É possível cadastrar para Ambos/Nicolas/Ester
- [ ] Nicolas e Ester têm notas/textos separados no mesmo filme
- [ ] Nota decimal 0–10 funciona
- [ ] Data vem preenchida com hoje e é editável
- [ ] Tags pré-definidas funcionam
- [ ] Favorito por perfil funciona
- [ ] Watchlist funciona e converte para assistido
- [ ] Página de detalhes mostra os dois reviews
- [ ] Páginas de perfil funcionam
- [ ] Configurações com PT/EN e personalização existem
- [ ] Estatísticas e Top 10 manual funcionam
- [ ] Interface é mobile-first e possui animações essenciais
