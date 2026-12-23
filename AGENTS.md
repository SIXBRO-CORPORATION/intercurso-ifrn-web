# Intercurso IFRN Web

Frontend do Intercurso IFRN: acompanhamento de partidas ao vivo, modalidades, equipes e painel de
gestão para monitores. Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack
Query e Zod. O backend é outro repositório (`intercurso-ifrn-backend`), consumido por `/api/*`.

Todo o código executável fica em `app/`. A documentação técnica fica em `docs/`. Este arquivo reúne
as regras de maior impacto e o índice dos documentos; o detalhe de cada assunto está no documento
indicado, que deve ser lido **antes** de alterar a área correspondente e **somente** ele (os demais
são desnecessários para a tarefa).

## Comandos

Executados dentro de `app/` (o ambiente de desenvolvimento normal é o Docker descrito em `README.md`).

| Comando | Função |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest (`vitest run`), com os projetos `unit` e `components` |
| `npm run build` | build de produção (`output: "standalone"`) |

Uma alteração só está concluída com `lint`, `typecheck`, `test` e `build` sem erro. É o que o CI
executa em PRs para `develop` e `main`. O hook de pré-commit roda `eslint --fix --max-warnings=0`
nos arquivos staged e `typecheck`.

## Regras invariantes

1. **Rotas centralizadas.** Toda página (`page.tsx`) tem uma entrada em
   `app/src/core/routes/route-registry.ts` (`ROUTES`), com `path` e `access`. O teste
   `route-registry.test.ts` compara as páginas de `app/app/` com o registro e falha em qualquer
   divergência. Um caminho fora do registro é reescrito por `app/proxy.ts` para `/_unregistered`
   (resulta em 404). Detalhes em `docs/ROUTING.md`.
2. **Links e redirecionamentos usam `href(chave, params)`**, importado de
   `@/core/routes/route-registry`. Caminhos literais (`"/partidas"`, template strings de URL) não
   são usados em código novo. `href` não monta query string; ela é anexada à parte.
3. **Controle de acesso por papel** (`USER` < `MONITOR` < `ADMIN`) é definido apenas no campo
   `access` do registro. Na UI, é aplicado por `AuthGuard` + `AccessGate` em
   `app/app/(dashboard)/layout.tsx`. Páginas fora desse layout não são protegidas
   automaticamente (usar `<AuthGuard>` na página). A UI controla somente a experiência; a
   autorização efetiva pertence ao backend. Detalhes em `docs/AUTH.md`.
4. **Next.js 16 difere de versões anteriores.** `proxy.ts` substitui `middleware.ts`, e `params` e
   `searchParams` são `Promise`. A documentação do framework instalado fica em
   `app/node_modules/next/dist/docs/` e prevalece sobre conhecimento prévio.
5. **Camadas.** `app/` (rotas finas) → `features/` → `infrastructure/`. `core/` não importa nada
   do projeto; `shared/` não importa `features/` nem `infrastructure/`. Uma feature só importa outra
   pelo `index.ts` público dela. Regras completas em `docs/ARCHITECTURE.md`.
6. **Dados externos.** Requisições HTTP ficam somente em `repositories/` da feature, usando `api`
   de `@/lib/axios`. Endpoints vêm de `@/core/config/endpoints`. A resposta é validada com Zod
   (`schema.parse`) antes de sair do repositório. A UI consome por hooks do TanStack Query.
7. **Estados de UI.** Telas que consomem dados tratam carregamento, erro, vazio e sucesso
   (`@/shared/components/request-states`).
8. **Testes colocalizados** ao lado do arquivo testado: `.test.ts` (ambiente node) e `.test.tsx`
   (jsdom). Convenções em `docs/CONVENTIONS.md`.
9. **Idioma.** Texto de interface, mensagens de erro e caminhos de URL em português do Brasil.
   Identificadores de código, chaves do registro de rotas e mensagens de commit em inglês
   (`feat(match): finish match from the monitor console`).
10. **Estilo.** Tokens semânticos de `app/app/globals.css` (sem hex nem cores literais em JSX) e
    `cn` de `@/lib/utils`. Detalhes em `docs/SHADCN_UI.md`.
11. **Documentação acompanha o código.** Alteração em rota, acesso, sessão, camada, token de UI ou
    canal realtime atualiza o documento correspondente na mesma mudança.
12. **Sem coautoria de IA.** Commits e pull requests não levam `Co-Authored-By` de IA,
    "Generated with" nem qualquer outra atribuição a assistentes.

## Como navegar (estratégia de indexação)

Ordem para localizar qualquer coisa, do mais barato ao mais caro:

1. **Rota → arquivo:** tabela "Índice de rotas" abaixo (a chave do registro leva à página e à view).
2. **Assunto → doc → seção:** tabelas "Índice da documentação" e "Seções por documento". Ler só a
   seção indicada (`grep -n "^## " docs/X.md`), não o arquivo inteiro. Todo doc começa com
   "Resumo operacional".
3. **Feature → arquivos:** tabela "Índice de features". Cada feature expõe a API pública em
   `index.ts`; começar por ele.
4. **Nome conhecido → grep:** convenções de nome abaixo permitem achar por padrão, sem listar pastas.
5. Só então abrir o arquivo. Evitar varrer `app/src` inteiro.

Padrões de nome (dentro de `app/src/features/<f>/`):

| Procurando | Padrão |
| --- | --- |
| Chamada HTTP | `repositories/<f>-repository.ts` |
| Schema Zod / tipo da API | `schemas/<f>-schema.ts` |
| Hook de leitura ou escrita | `hooks/use-*.ts` |
| Tela inteira (montada pela página) | `components/*-view.tsx` |
| Regra de negócio pura | `utils/*.ts` (teste ao lado, `*.test.ts`) |
| Mensagem de erro traduzida do backend | `utils/*-error.ts` |
| Constantes / rótulos | `constants/index.ts` |
| Endpoint | `core/config/endpoints/index.ts` (`<DOMINIO>_API`) |
| Caminho de rota | `core/routes/route-registry.ts` (`ROUTES`) |
| Fixtures de teste | `src/tests/*-fixtures.ts` |

### Índice de rotas (chave → caminho → acesso → onde está)

| Chave | Caminho | Acesso | Página (`app/app/`) | View / feature |
| --- | --- | --- | --- | --- |
| `home` | `/` | público | `page.tsx` | `home/components/home-view.tsx` (entrar com SUAP ou ver como visitante; quem já entrou vai para a tela da própria visão) |
| `studentHome` | `/inicio` | público | `(public)/inicio` | `home/components/student-today-view.tsx` ("Hoje" do aluno: ao vivo, próximos, resultados e amanhã) |
| `login` | `/login` | público | `(auth)/login` | `features/auth` (`LoginButton`) |
| `authCallback` | `/auth/callback` | público | `(auth)/auth/callback` | `features/auth/services/auth-service.ts` |
| `matches` | `/partidas` | público | `(public)/partidas` | `match/components/match-list-view.tsx` |
| `match` | `/partidas/:id` | público | `(public)/partidas/[id]` | `match/components/match-detail-view.tsx` |
| `bracket` | `/chaveamento` | público | `(public)/chaveamento` | `bracket/components/bracket-view.tsx` |
| `monitorMatches` | `/hoje` | MONITOR | `(dashboard)/hoje` | `match/components/monitor-match-list-view.tsx` ("Hoje": partidas da temporada ativa por dia, modalidade e situação; cada linha abre a mesa, ou a correção de lances quando a partida já terminou) |
| `matchConsole` | `/partidas/:id/mesa` | MONITOR | `(dashboard)/partidas/[id]/mesa` | `match/components/match-console-view.tsx` ("Mesa": conferir e começar, gol/ponto, cartão, fim do tempo, intervalo, pênaltis, sets do vôlei, encerrar e desfazer) |
| `matchCorrections` | `/partidas/:id/corrigir` | MONITOR | `(dashboard)/partidas/[id]/corrigir` | `match/components/match-corrections-view.tsx` ("Corrigir lances": linha do tempo por tempo/set e impacto antes de apagar) |
| `createBracket` | `/chaveamento/novo` | MONITOR | `(dashboard)/chaveamento/novo` | `bracket/components/create-bracket-view.tsx` ("Chaves": modalidades e, depois, o formato) |
| `manageModalities` | `/modalidades/gerenciar` | MONITOR | `(dashboard)/modalidades/gerenciar` | `modality/components/modality-admin-view.tsx` |
| `createModality` | `/modalidades/nova` | MONITOR | `(dashboard)/modalidades/nova` | `modality/components/create-modality-form.tsx` |
| `seasons` | `/temporadas` | MONITOR | `(dashboard)/temporadas` | `season/components/season-list.tsx` (com temporada em curso, abre direto nela via `season-detail-view.tsx` com `root`; sem ela, "Nenhum Intercurso rolando agora" e as anteriores) |
| `seasonCreate` | `/temporadas/nova` | MONITOR | `(dashboard)/temporadas/nova` | `season/components/create-season-form.tsx` |
| `season` | `/temporadas/:id` | MONITOR | `(dashboard)/temporadas/[id]` | `season/components/season-detail-view.tsx` (encerrar é um modo dela: `finish-season-view.tsx`) |
| `registrations` | `/inscricoes` | MONITOR | `(dashboard)/inscricoes` | `team/components/review-queue-view.tsx` ("Inscrições": fila de equipes enviadas, prontas e travadas; aprovar em lote) |
| `donationDesk` | `/inscricoes/balcao` | MONITOR | `(dashboard)/inscricoes/balcao` | `team/components/donation-desk-view.tsx` ("Balcão de doações": busca por nome, setas e Enter confirmam) |
| `registration` | `/inscricoes/:id` | MONITOR | `(dashboard)/inscricoes/[id]` | `team/components/team-review-view.tsx` ("Analisar equipe": integrantes, doações, checklist, aprovar, pedir ajuste) |
| `manageUsers` | `/usuarios` | ADMIN | `(dashboard)/usuarios` | `users/components/user-admin-view.tsx` |
| `retrospective` | `/retrospectiva` | público | `(public)/retrospectiva` | `retrospective/components/retrospective-view.tsx` |
| `teamRetrospective` | `/retrospectiva/equipes/:id` | USER | `(dashboard)/retrospectiva/equipes/[id]` | `retrospective/components/team-retrospective-view.tsx` |
| `badges` | `/conquistas` | USER | `(dashboard)/conquistas` | `retrospective/components/badges-view.tsx` |
| `myTeams` | `/equipes` | USER | `(dashboard)/equipes` | `team/components/my-teams-view.tsx` |
| `createTeam` | `/equipes/nova` | USER | `(dashboard)/equipes/nova` | `team/components/new-team-view.tsx` (carrega temporada e equipes; monta `create-team-view.tsx`: "Nova equipe" e, depois, "Chamar o time") |
| `team` | `/equipes/:id` | USER | `(dashboard)/equipes/[id]` | `team/components/team-detail-view.tsx` (sala da equipe: montando, fechado, em análise, aprovada, ajuste) |
| `teamCall` | `/equipes/:id/convite` | USER | `(dashboard)/equipes/[id]/convite` | `team/components/team-call-view.tsx` ("Chamar o time": arte, mensagem, link, story, QR e novo convite) |
| `teamInvite` | `/convite/:token` | USER | `(dashboard)/convite/[token]` | `team/components/team-invite-view.tsx` (visitante vai ao login e volta ao convite) |
| `profile` | `/perfil` | USER | `(dashboard)/perfil` | `shell/components/profile-view.tsx` |
| `activity` | `/atividade` | USER | `(dashboard)/atividade` | `notifications/components/activity-view.tsx` |
| `notificationSettings` | `/perfil/avisos` | USER | `(dashboard)/perfil/avisos` | `notifications/components/notification-settings-view.tsx` |

Fonte da verdade é `route-registry.ts`; esta tabela é só atalho. Ao mexer em rota, atualizá-la junto.

### Índice de features (`app/src/features/`)

| Feature | Responsabilidade | API pública | Pontos de entrada |
| --- | --- | --- | --- |
| `auth` | login SUAP, sessão, guards | via `contexts/` e `components/` | `contexts/auth-context.tsx`, `services/auth-service.ts`, `components/auth-guard.tsx`, `components/access-gate.tsx` |
| `match` | partidas públicas, mesa e correção de lances do monitor, tempo real | `index.ts` | `repositories/match-repository.ts`, `hooks/use-match-live.ts`, `hooks/use-matches-live.ts`, `components/match-console-view.tsx`, `components/match-corrections-view.tsx`, `utils/event-impact.ts`, `utils/match-console.ts` |
| `bracket` | chaveamento da temporada (grupos, mata-mata, vagas, sorteio e campanha) | `index.ts` | `repositories/bracket-repository.ts`, `hooks/use-brackets.ts`, `utils/bracket-rounds.ts` |
| `share` | artes para compartilhar (canvas): gol, resultado, escalação, classificação | `index.ts` | `components/share-dialog.tsx`, `utils/draw-art.ts` |
| `retrospective` | retrospectiva da temporada, visualizações de jogos e conquistas | `index.ts` | `utils/chapters.ts`, `repositories/retrospective-repository.ts` |
| `notifications` | seguir jogos e equipes, avisos no navegador (FCM) e Atividade | `index.ts` | `components/follow-match-button.tsx`, `utils/web-push.ts` |
| `home` | entrada do app e Início do aluno | — | `components/home-view.tsx`, `components/student-today-view.tsx` |
| `modality` | modalidades e regras de gênero/tamanho | `index.ts` | `hooks/use-modalities.ts`, `utils/modality-rules.ts` |
| `season` | temporadas, período de inscrição | `index.ts` | `hooks/use-active-season.ts`, `utils/registration-state.ts`, `utils/create-season.ts` |
| `shell` | layout autenticado, navegação por visão (aluno, monitor, admin), troca de visão do admin, perfil | `index.ts` | `components/app-shell.tsx`, `components/view-switcher.tsx`, `hooks/use-view-mode.ts`, `constants/nav.ts` |
| `team` | equipes, criação (nova equipe e convite), entrada pelo link de convite | `index.ts` | `components/create-team-view.tsx`, `components/team-invite-view.tsx`, `components/team-detail-view.tsx`, `utils/team-permissions.ts`, `hooks/use-create-team.ts`, `hooks/use-join-team.ts`, `utils/team-submission.ts` (regras de envio e doações), `utils/invite-error.ts`, `repositories/team-repository.ts` |
| `users` | dados do próprio usuário (sessão); listagem, busca, criação e edição pelo admin | `index.ts` | `hooks/use-my-profile.ts`, `utils/profile-fields.ts`, `repositories/user-repository.ts` |

Infra e utilidades transversais:

| Assunto | Arquivo |
| --- | --- |
| Cliente HTTP (`api`, `authHttp`, refresh) | `app/src/lib/axios.ts` |
| Provider do TanStack Query | `app/src/lib/query-provider.tsx` |
| Sessão em memória | `app/src/core/auth/session-store.ts` |
| Cliente SSE | `app/src/infrastructure/realtime/realtime-client.ts` |
| Contratos realtime | `app/src/core/realtime/types.ts` |
| Retorno pós-login | `app/src/infrastructure/storage/return-to-storage.ts` |
| Envelope de resposta da API | `app/src/shared/schemas/envelope-schema.ts` |
| Moldura de página (título, voltar, ações) | `app/src/shared/components/page.tsx` |
| Estados de loading/erro/vazio | `app/src/shared/components/request-states.tsx` |
| Primitivos shadcn | `app/src/shared/components/ui/` |
| Tokens de design | `app/app/globals.css` |
| Barreira de rotas fora do registro | `app/proxy.ts` |

## Índice da documentação

| Tarefa | Documento |
| --- | --- |
| Criar, renomear ou remover rota; proteger página; montar links; `proxy.ts` | `docs/ROUTING.md` |
| Login SUAP, sessão, token, refresh, papéis, guards, retorno pós-login | `docs/AUTH.md` |
| Estrutura de pastas, camadas, fluxo de dados, nova feature | `docs/ARCHITECTURE.md` |
| Nomenclatura, componentes React, imports, testes, commits | `docs/CONVENTIONS.md` |
| SSE, eventos ao vivo, ticket, novo canal | `docs/REALTIME.md` |
| Componentes de UI, tokens de design, CLI do shadcn, referências visuais | `docs/SHADCN_UI.md` |
| Bibliotecas adotadas, variáveis de ambiente | `docs/stack.md` |
| Subir o ambiente, Docker, branches | `README.md` |

### Seções por documento (ler só a que interessa)

| Documento | Seções úteis |
| --- | --- |
| `docs/ROUTING.md` | Estrutura do registro · `href` · `findRoute` · `proxy.ts` · Controle de acesso na UI · Procedimentos (criar, renomear, remover rota, alterar papel, query string) · Armadilhas |
| `docs/AUTH.md` | Modelo de sessão · Fluxos (bootstrap, login, renovação, logout, caminho de retorno) · Guards e papéis · Como usar em código novo · Armadilhas |
| `docs/ARCHITECTURE.md` | Mapa de pastas · Camadas · Anatomia de uma feature · Fluxo de dados (repositório, hooks) · Server × Client · Criar uma feature nova · Correspondência com o backend |
| `docs/CONVENTIONS.md` | Idioma · Nomenclatura · Onde colocar cada código · Componentes React · Imports · Testes · Qualidade · Commits e branches |
| `docs/REALTIME.md` | Fluxo · Contrato (ticket, stream) · Cliente · Como consumir numa feature · Criar um canal novo · Limitações |
| `docs/SHADCN_UI.md` | Estado do shadcn · Tokens (cores, raios, tipografia, foco) · Componentes compartilhados · Adicionar um primitivo · Regras de uso |
| `docs/stack.md` | Uso por tema (axios, Query, Zod, datas, Vitest, Next 16) · Variáveis de ambiente |

Design de referência das telas: <https://claude.ai/artifact/QJU5Uj5YxCTPFHRKcStWsb> (consultar só a tela em implementação).

## Mapa do código

```text
app/
├── app/                 # App Router: páginas finas, layouts, globals.css
│   ├── (public)/        # sem login obrigatório
│   ├── (auth)/          # login e callback do SUAP
│   └── (dashboard)/     # telas autenticadas (AuthGuard + AccessGate)
├── proxy.ts             # barra caminhos fora do registro de rotas
└── src/
    ├── core/            # contratos globais: routes, auth/session-store, realtime/types, config/endpoints
    ├── features/        # auth, bracket, match, modality, season, shell, team, users
    ├── infrastructure/  # realtime/realtime-client (SSE), storage/return-to-storage
    ├── lib/             # axios (api, authHttp), query-provider, utils (cn), iso-date
    ├── shared/          # components (+ ui/ do shadcn), schemas/envelope-schema, utils
    └── tests/           # setup.ts e fixtures compartilhadas
```

## Estado atual (pontos que costumam gerar dúvida)

- `app/app/page.tsx` (rota `home`, `/`) é a entrada do design (`Home.dc.html`), sem menu. "412 pessoas acompanhando" e o total de equipes não têm
  endpoint público e ficaram de fora. A nota "os jogos que você seguir ficam guardados neste navegador" é do design, mas hoje seguir um jogo pede login.
- As telas sem página no design continuam removidas e respondem 404: lista de modalidades e times da modalidade. Já voltaram, com design próprio, as telas de gestão de
  temporadas, modalidades e chaveamento (rotas MONITOR acima).
- No domínio `users`, o perfil só lê a sessão; a administração (`/usuarios`) lista, busca e filtra, e cria e edita
  em diálogos. O protótipo não tem essa tela: ela segue o desenho das demais telas do monitor. Do protótipo, ainda não há telas de
  cadastro de modalidade, edição de chaveamento, detalhe/análise de equipe; os itens de menu
  correspondentes entram em `features/shell/constants/nav.ts` junto com as rotas.
- A criação de equipe tem rota própria, `/equipes/nova` (`new-team-view.tsx` monta `create-team-view.tsx`: "Nova equipe"); ao criar, vai para
  "Chamar o time" (`/equipes/:id/convite`, reabrível pela sala). O link de convite (`buildInviteUrl`, `/convite/:token`) abre `team-invite-view.tsx`.
  A sala (`team-detail-view.tsx`) segue o design: `team-room-header`, `team-progress`, `team-members-list` (menu por integrante), `team-invite-panel`
  (convite compacto), `team-activity` e, depois da inscrição, `team-review-panels` (doações, aprovada, ajuste). Regras puras em `utils/team-room.ts`.
- O envio da equipe (`PATCH /api/team/:id/submit`) parte do botão "Inscrever equipe" da sala (`team-submit-dialog.tsx`). O bloqueio é calculado em
  `utils/team-submission.ts` com a regra da modalidade, o gênero dos integrantes e o período de inscrições; `can_submit`, `submit_blocked_reason`,
  `rejection_reason` e `can_return_to_draft` do detalhe são opcionais e complementam a regra local (nomes a confirmar com o backend).
- "Montando" e "Fechado" não existem na API: o rascunho vira "Fechado" na UI quando atinge o mínimo da modalidade (`getRoomPhase`). `REJECTED` aparece
  como "Precisa de ajuste" e só nesse status há "Reabrir o time" (`PATCH /api/team/:id/return-to-draft`): o backend não reabre equipe em análise.
- Contrato do detalhe da equipe (`team-detail-schema.ts` traduz a API): `donation_status` vira `has_donated`, `gender` "M"/"F" vira "MALE"/"FEMALE", `submmited_at`
  (com dois "m") vira `submitted_at` e o adversário do `next_match` é a equipe de `team1`/`team2` com outro `team_id`. Remover integrante é só do dono, em rascunho.
- O local do jogo (`location`) aparece na partida, em Jogos, no Início e no Hoje.
- `GET /api/team` devolve ao aluno só as equipes dele, então a contagem "N equipes até agora" e a checagem prévia de nome repetido não são possíveis: o nome repetido
  vem da recusa 400 do backend (`isTeamNameTakenError`). O detalhe da equipe responde 400 (não 403/404) para "Time não encontrado" e "sem permissão"; monitor e admin
  não veem equipes em rascunho. `getTeamLoadErrorKind` trata esses 400.
- A atividade da sala é derivada de `joined_at`; a API não traz troca de capitã. Frequência (SUAP), prazo da doação, "Lembrar quem falta" e o link curto
  `intercurso.app/c/…` do design ainda não têm dado ou endpoint. O `invite_token` só chega ao dono e ao monitor, então o convite não aparece para integrantes.
- A barra lateral do aluno (e do visitante) tem Início, Jogos, Tabela, Atividade e Você, mais a seção "Minhas equipes" (cada equipe abre a sala).
  Modalidades (catálogo do aluno), do design, não tem rota nem tela.
- Visões (`features/shell/hooks/use-view-mode.ts`, salvo em `localStorage` por conta): o monitor fica sempre no painel dele (Hoje, Inscrições, Chaves,
  selo MONITOR), sem troca. Só o admin tem "Visualizar como" no menu (Aluno, Monitor, Admin; começa em Admin). O menu de admin soma Temporada,
  Modalidades e Usuários (este não está no design). Vendo como aluno, o `AppShell` mostra o aviso com "Voltar para Admin" e os botões de gestão somem.
  A troca muda só a UI: o `access` das rotas não mudou, então o monitor ainda abre `/temporadas` e `/modalidades/gerenciar` pela URL.
  A troca vive na barra lateral; na barra inferior do celular não há o seletor.
  Na mesa e em Corrigir lances o item Hoje fica marcado. A tela pública da partida mostra "Abrir a mesa" (ou "Corrigir lances", se encerrada)
  só para monitor e admin fora da visão de aluno; o design não prevê esse atalho.
- Hoje (`/hoje`, fluxo M1 do design, `monitor-match-list-view.tsx`): ao vivo, "A seguir" (card da próxima), "Depois" e "Encerradas", com o painel "Seu dia". Os filtros
  de dia, modalidade e situação (na URL) não existem no design e seguem o padrão da lista pública. Cada linha e o botão "Abrir a mesa" levam à mesa (`/partidas/:id/mesa`); partidas encerradas levam a "Corrigir lances" (`/partidas/:id/corrigir`). Lacunas com o backend: times aprovados e nº de atletas,
  mesa/monitor atribuído a cada partida ("na sua mesa") e o aviso "Antes das 14:00" (atleta suspensa, partidas sem horário) não vêm na partida e ficaram de fora.
- Inscrições (fluxo M3 do design): a fila (`useReviewQueue`) lista as equipes da temporada ativa e busca o detalhe de cada enviada, porque a lista não traz
  doações nem gênero. "Prontas" e "travadas" vêm de `utils/team-review.ts` (integrantes, doações e cota de gênero da modalidade mista). Lacunas com o backend:
  frequência SUAP e matrícula (colunas e linha do checklist do design), `donation_confirmed_by/at` no `TeamMemberResponse`, `can_approve`/`approve_blocked_reason`
  no detalhe, nome do campo do motivo em `PATCH /reject` (hoje `reason`), rascunhos (o monitor não os vê), quem enviou a equipe. O balcão (`donation-desk-view.tsx`) deriva as pendentes dos detalhes das equipes enviadas e aprovadas;
  busca só por nome e equipe (sem matrícula), "Confirmadas hoje" conta só o que foi confirmado nesta tela e não há Desfazer (sem endpoint). O contador do menu
  e "Lembrar as 5 do prazo" não foram implementados.
- Mesa e Corrigir lances (fluxos M1 e M2 do design, issues #112 e #113): usam só os endpoints existentes (`/api/match/:id/{start,goal,card,clock/*,period/*,set/end,penalty-shootout/*,finish}`,
  `DELETE event/:event_id`). Iniciar e encerrar pedem segurar o botão (`hold-button.tsx`); gol, cartão e pênalti têm o aviso "Desfazer" por 5 s e Ctrl Z abre a confirmação; ambos apagam pelo `event_id` do lance mostrado, não pelo "último". O impacto de apagar
  um lance (placar antes e depois, vencedora, 2º amarelo com expulsão, set já fechado) é calculado na UI em `utils/event-impact.ts`; depois de apagar, o `correction_alert` do backend aparece na tela.
  Lacunas com o backend, deixadas de fora: motivo da correção (o `DELETE` não recebe motivo) e o histórico de correções; tarefas no Hoje e aviso à torcida; fila offline do lance; mesa atribuída a um monitor,
  "Passar a mesa" e "pessoas seguem este jogo"; local ("Ginásio") na mesa; "avança à semi" no encerramento. O desempate do mata-mata segue `tiebreak_mode` da modalidade (pênaltis, prorrogação repetida até desempatar ou ponto em quadra). O vencedor (`winner_id`) não muda sozinho ao apagar um lance de partida
  encerrada: o aviso manda conferir o chaveamento. "Corrigir" um lance é apagar e lançar de novo; não há edição.
- Não há MSW nem Playwright instalados.
