# UI: shadcn/ui, tokens e design system

Regras para criar e estilizar componentes. Estrutura de pastas em `ARCHITECTURE.md`.

## Resumo operacional

- Tailwind CSS 4 com tokens em CSS (`app/app/globals.css`). **Não existe** `tailwind.config.js`; não
  criar.
- Cores, raios, sombras e tipografia vêm de tokens semânticos. Proibido hex, `rgb()` e classes de
  paleta crua (`bg-green-600`, `text-neutral-500`) em JSX novo.
- Primitivos shadcn ficam em `src/shared/components/ui/` e são código do projeto (editáveis). Não
  recebem entidades de domínio.
- `cn` (merge de classes) vem de `@/lib/utils`.
- Referência visual das telas: <https://claude.ai/artifact/QJU5Uj5YxCTPFHRKcStWsb>.

## Estado do shadcn neste projeto

`app/components.json`:

| Campo | Valor |
| --- | --- |
| `style` | `radix-nova` |
| `rsc` | `true` |
| `tailwind.config` | vazio (Tailwind 4) |
| `tailwind.css` | `app/globals.css` |
| `tailwind.cssVariables` | `true`, `baseColor: neutral` |
| `iconLibrary` | `lucide` |
| `aliases.components` / `ui` | `@/shared/components` / `@/shared/components/ui` |
| `aliases.lib` / `hooks` | `@/lib` / `@/shared/hooks` |
| `aliases.utils` | `@/shared/utils/cn` — **caminho inexistente** |

Divergências conhecidas (atenção ao usar a CLI):

- O helper `cn` real é `export { cn } from "cn"` em `src/lib/utils.ts` (pacote npm `cn`). Os
  primitivos de `ui/` e vários componentes importam `cn` diretamente de `"cn"`; código novo usa
  `@/lib/utils`. Componentes gerados pela CLI trazem `@/shared/utils/cn`: corrigir o import para
  `@/lib/utils` (ou ajustar `aliases.utils` no `components.json` para `@/lib/utils`).
- Os primitivos existentes foram **adaptados** ao design do produto (botão pill, variantes
  próprias). Não regenerar por cima com `shadcn add --overwrite`.
- `Slot` vem de `radix-ui` (`import { Slot } from "radix-ui"`).

### Primitivos presentes em `ui/`

`alert`, `avatar`, `badge`, `button`, `calendar`, `card` (`Card`, `CardHeader`), `chip`,
`date-picker`, `dialog`, `empty`, `field-class` (classes comuns de campo), `popover`, `skeleton`,
`tabs`. Verificar a pasta antes de adicionar algo para evitar duplicação.

Variantes existentes:

| Componente | Variantes |
| --- | --- |
| `Button` `variant` | `default` (branco), `secondary` (`bg-muted`), `ghost`, `danger`, `danger-ghost` |
| `Button` `size` | `default` (44px), `sm` (40px), `lg` (52px), `icon` (44px), `icon-sm` (40px) |
| `Badge` `variant` | `neutral`, `success`, `warning`, `danger` |
| `Alert` `variant` | `default`, `destructive`, `success`, `warning` |
| `Avatar` `tone` / `size` | `crest` (cor derivada do nome, `shared/utils/crest-tone.ts`), `brand`, `monitor` (perfil no menu do monitor) / `xs`, `sm`, `default`, `md`, `lg`, `xl`, `2xl` |
| `Tabs` | uma só aparência, controle segmentado |
| `Dialog` | `DialogIcon` (ícone em círculo no topo das confirmações); `DialogFooter` empilha as ações. `DialogContent layout="form"`: alinhado à esquerda, até 520px, botões lado a lado (diálogos do monitor) |

`Button` aceita `asChild` (renderiza o filho, p.ex. `<Link>` ou `<a>`).

## Tokens (`app/app/globals.css`)

O tema é único e **escuro**. Blocos: `:root` (valores), `@theme inline` (mapeia variáveis para
utilitários Tailwind), `@theme` (raios e sombras) e `@utility` para a escala tipográfica.

### Cores semânticas

Camadas, da mais funda à mais elevada: `bg-background` (página) → `bg-popover` (painel, diálogo) →
`bg-card` → `bg-muted` (item elevado, hover, campo) → `bg-selected`.

| Uso | Utilitários |
| --- | --- |
| Texto, do mais forte ao mais fraco | `text-foreground`, `text-text-secondary`, `text-muted-foreground`, `text-faint` |
| Ação primária (branca) | `bg-primary`, `text-primary-foreground`, `hover:bg-primary-hover` |
| Ao vivo, sucesso | `text-live`, `bg-live`, `text-live-foreground`, `bg-live-soft`, `border-live-strong` |
| Erro | `bg-destructive`, `bg-danger-soft`, `text-danger-text` |
| Aviso | `bg-warning`, `bg-warning-soft`, `text-warning`, `stroke-warning-line` (traço decorativo da arte do convite) |
| Súmula e escudos | `bg-card-yellow`, `bg-card-red`, `bg-crest`, `bg-crest-<curso>` |
| Borda / foco / fundo de diálogo | `border-border`, `border-border-strong`, `ring-ring`, `bg-overlay` |

- Verde significa "ao vivo" (ou confirmação). Ação primária é branca, nunca verde.
- Para nova cor: definir a variável em `:root`, mapear em `@theme inline` (`--color-<nome>`) e usar o
  utilitário. Nunca colocar o valor direto no componente.

### Raios, sombras

- Raios: `rounded-xs` (4px), `sm` (8px), `md` (12px), `lg` (16px), `xl` (20px, cartões), `2xl` (24px),
  `3xl` (28px); botões são `rounded-full`.
- Sombra: `shadow-popover` (diálogo e popover).

### Tipografia

Fonte Figtree (variável `--font-figtree`, carregada em `app/layout.tsx`, pesos 400/600/700/800). O
`body` já usa `type-body`. Escala por utilitários próprios:

`type-score`, `type-h1`, `type-title`, `type-h2`, `type-h3`, `type-body`, `type-small`, `type-overline`.

Título da tela: cada tela monta a própria moldura com `Page` (`shared/components/page.tsx`: título,
selo de status, subtítulo, voltar e ações). Nas telas do monitor o voltar fica acima do título
(`backAbove`). Telas de borda a borda (Jogos, Partida) usam `pageClass` ou espaçamento
próprio. O `AppShell` não coloca título nem espaçamento.

### Texto de interface

Sem "·" nem travessão entre informações (usar vírgula ou ponto). Placar "14 x 11". Botões com verbo.
Diálogo de confirmação pergunta algo concreto.

### Foco

`focus-visible:ring-3 focus-visible:ring-ring` nos primitivos (anel claro). Elemento interativo novo
mantém foco visível; dentro de listas com borda recortada, usar também `focus-visible:ring-inset`.

## Componentes compartilhados (`src/shared/components/`)

`page` (`Page`, `BackLink`, `pageClass`), `form-field` (`FormField`, `formFieldClass`, `formLabelClass`,
`sectionLabelClass`: campos e rótulos dos formulários do monitor), `live-dot`, `request-states` (`ListSkeleton`, `ErrorState`,
`EmptyState`, `InlineError`, `useOnline`). `ErrorState` troca para "Sem conexão" quando o navegador está offline. Entram aqui apenas
componentes sem domínio usados por duas ou mais features. Componente com regra de domínio fica em
`features/<f>/components`.

## Adicionar um primitivo

```bash
cd app
npx shadcn@latest add <componente>
```

1. Conferir se já existe em `ui/` ou se `shared/components` resolve.
2. A CLI cria o arquivo em `src/shared/components/ui/`. Corrigir o import de `cn` (ver acima).
3. Trocar cores/raios padrão por tokens do projeto; alinhar variantes às existentes (pill, estados
   `disabled`, foco).
4. Manter genérico: sem props de domínio. Variante nova entra no `cva` do próprio primitivo.
5. Garantir acessibilidade: foco, estados `disabled`/erro/carregando, `aria-*` herdados do Radix.
6. Componente que depende de `radix-ui` usa o pacote único `radix-ui`.
7. Rodar `lint`, `typecheck`, `test` e `build`.

## Regras de uso

- Não editar `node_modules` nem depender de componente remoto em runtime.
- Não copiar um primitivo para dentro de uma feature; reutilizar ou estender o de `ui/`.
- Diferença só de aparência: variante ou `className`, não componente duplicado.
- Ícones: `lucide-react`, com `aria-hidden` quando decorativos; traço global em `svg.lucide`
  (`stroke-width: 2.2`).
- Responsivo mobile-first. Além de `sm:`/`md:`/`lg:` há `rail:` (900px) e `side:` (1180px), do `AppShell`:
  barra inferior → trilho de ícones → menu lateral completo.
- Texto de interface em pt-BR.

## Referência visual

O design vigente é o protótipo navegável em <https://claude.ai/artifact/QJU5Uj5YxCTPFHRKcStWsb> (não é código do projeto).
Consultar somente a tela que está sendo implementada ou ajustada.
