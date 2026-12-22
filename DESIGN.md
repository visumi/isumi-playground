# Design System

## Direction

Isumi Playground é uma caixa de ferramentas pessoal que deve parecer um app nativo da Apple: calma, precisa e premium. Interface a serviço da tarefa, sem landing page, sem painel SaaS genérico.

A referência visual é a Human Interface Guidelines (skill apple-design), adaptada a Angular e Tailwind v4: superfícies agrupadas, cantos arredondados, preenchimentos translúcidos, fonte do sistema, ícones Lucide e movimento com curvas de mola.

## Visual Principles

- Só existe o tema escuro (`color-scheme: dark`). Não há tema claro nem `dark:` do Tailwind.
- O roxo da marca (systemPurple ajustado) é usado em ação primária, item ativo, foco e gráficos. Texto e ícone roxos usam `text-primary-text`; fundo roxo com texto claro usa `bg-primary`.
- Fundos: `bg-background` (agrupado) com `bg-card` por cima. Campos e controles usam preenchimento `bg-secondary`, sem borda.
- Vidro (`--glass-bg` + blur) só em barras de navegação flutuantes. Nunca atrás de texto de conteúdo.
- Raios: 10 / 14 / 18 / 22 px (`rounded-sm/md/lg/xl`). Alvos de toque de pelo menos 44 px.
- Movimento: curvas `--ease-spring` e `--ease-out`, durações 150 / 300 / 420 ms. Troca de rota com View Transitions, sheets sobem de baixo no celular, skeletons sem brilho, só com o pulsar de opacidade. Tudo respeita `prefers-reduced-motion`; blur respeita `prefers-reduced-transparency`.
- Hover não move nem escala. O estado pressionado (`active:scale-[0.97]`) é a única exceção, como nos apps da Apple.
- Tipografia: pilha `-apple-system, "SF Pro Text", "SF Pro Display", Inter`. A SF Pro vem do sistema da Apple; não hospedamos os arquivos (licença). Em Windows e Android cai no Inter.

## Color Strategy

Use sempre os tokens semânticos de `apps/web/src/styles.scss` (`bg-background`, `bg-card`, `bg-secondary`, `text-muted-foreground`, `bg-primary`, `text-primary-text`, `text-destructive`, `bg-destructive-fill`, `text-success`, `text-warning`). 

Não use classes cruas de paleta (`zinc-*`, `purple-*`, `red-*`) em superfícies. Exceções: cores de categoria e marcadores de mapa, que usam o tom claro da própria cor (`text-violet-100`).

Contraste mínimo de 4,5:1 para texto. Fundo vermelho com texto claro usa `bg-destructive-fill`, não `bg-destructive`.

### Sem preto nem branco

Nunca usar preto ou branco puros nem quase puros, inclusive em sombras, véus, vidro e brilhos (translúcidos usam as cores abaixo com alfa). Nada mais claro que `#f2f2f7` nem mais escuro que `#1c1c1e`: esses dois extremos da paleta do fundo substituem branco e preto. Exceções: logos de marcas, mapas e imagens de terceiros, e máscaras CSS (só o alfa importa).

Sobre fundo colorido, texto e ícones usam o tom mais claro da paleta daquela cor, nunca branco, preto ou cinza neutro. Se o fundo for claro demais para dar 4,5:1, usam o tom mais escuro da mesma cor.

Valores aplicados em `styles.scss`:

| Token | Valor |
|---|---|
| `--background` | `#1c1c1e` |
| `--card` | `#2c2c2e` |
| `--foreground` | `#f2f2f7` |
| `--label-2` | `#c0c0c6` |
| `--subtle` | `#ababb1` |
| `--primary-text` | `#d795f7` |
| `--red` | `#ff5a4d` |
| `--green` | `#30d158` |
| `--orange` | `#ff9f0a` |

| Fundo colorido | Texto e ícones | Contraste (calculado) |
|---|---|---|
| roxo `#9a3fd0` | `#f7ebfd` | ~4,6:1 |
| vermelho `#c4001a` | `#ffe5e3` | ~5,2:1 |

Em fundos tingidos (`bg-success/10`, `bg-primary/15` etc.), texto e ícones usam `text-on-success`, `text-on-destructive`, `text-on-warning` ou `text-on-primary`: o tom mais claro da cor. Nos cards de resumo com valor em dinheiro, só o valor usa `text-on-*`; rótulo e ícone ficam em `text-success` e `text-destructive`.

Os marcadores do mapa seguem a mesma regra: o texto é o tom claro ou escuro da cor do próprio marcador (`--trip-map-marker-fg`).

Outras cores ganham o seu tom quando surgir um fundo com elas, pelo mesmo critério (nunca mais claro que `#f2f2f7` em luminosidade).

## Component Vocabulary

Buttons:

- Primary: `bg-primary text-primary-foreground`, 40-44px height.
- Secondary: `bg-secondary text-secondary-foreground`, no border by default.
- Ghost: transparent until hover, then `hover:bg-accent hover:text-accent-foreground`.
- Destructive: use `bg-destructive` or `text-destructive`, never reuse orange or purple as a generic warning color.
- Button hover should not move the control. Use background, foreground, border, and ring changes instead of translate or scale.
- Buttons should be borderless by default. Do not use bordered buttons for routine actions like refresh, logout, save, delete, navigation, or OAuth sign-in.
- If a button needs separation, prefer background contrast, subtle shadow, text/icon color, or focus ring. A border is reserved for rare contexts where the button sits on an indistinguishable surface and no other affordance is sufficient.

Navigation:

- Sidebar is the anchor surface, darker than content.
- Active items use `sidebar-primary`/`sidebar-accent` tokens plus strong foreground.
- Icons use `@lucide/angular`.
- Keep labels short and scannable.

Cards and panels:

- Use `bg-card`, `text-card-foreground`, and `border-border`; shadows should be minimal on dark surfaces.
- Radius: `rounded-xl` (22 px) em cards e painéis, `rounded-md` em controles.
- No nested cards. Use section dividers, rows, or grouped fields instead.
- Card hover should not lift, jump, or scale by default. Use border, background, or foreground emphasis for clickable cards.

Forms:

- Inputs use `bg-background` or `bg-secondary` with visible `border-input`.
- Placeholder text must meet contrast and be visibly lower emphasis than entered text.
- Focus uses `ring-ring`, with Tailwind focus utilities.

States:

- Loading uses skeletons, not centered spinners inside empty content.
- Empty states should teach the next action in one sentence.
- Errors use destructive tokens and clear text. No left-stripe alerts.

## Layout

- Authenticated pages use shell + sidebar + topbar.
- Content width stays constrained, but tool screens may use dense two-column layouts when useful.
- Mobile collapses structurally: sidebar becomes top navigation, actions stack, and tool/card grids become single column.
- Product headings are fixed rem sizes. Avoid fluid `clamp()` display headings in task UI.

## Typography

Fonte: SF Pro do sistema, com Inter como reserva. Só estes estilos existem; não use tamanhos arbitrários (`text-[1.15rem]`).

| Papel | Classe | Tamanho | Peso | Uso |
|---|---|---|---|---|
| Large title | `text-4xl` | 34 px (28 no celular) | bold | h1 da página |
| Title 1 | `text-3xl` | 28 px | semibold | título de card grande, valor-herói |
| Title 2 | `text-2xl` | 22 px | semibold | número de resumo, título de tela interna |
| Title 3 | `text-xl` | 20 px | semibold | h2 de seção, título de modal |
| Headline | `text-base` | 16 px | semibold | h3, título de painel ou card |
| Body | `text-sm` | 14 px | regular; `font-medium` em nome de linha e rótulo | texto corrido, linhas |
| Footnote | `text-footnote` | 13 px | regular/medium | descrições auxiliares |
| Caption | `text-xs` | 12 px | regular/medium | hora, contagem, legenda |
| Caption 2 | `text-caption` | 11 px | medium | tags pequenas, rótulo da tab bar |

- Pesos permitidos: regular, `font-medium`, `font-semibold` e `font-bold` (só no large title). Valores em `<strong>` ficam semibold; use `tabular-nums` em dinheiro e contagens.
- Três níveis de cor de texto, `text-foreground` (principal), `text-muted-foreground` (secundário, descrições e rótulos) e `text-subtle` (terciário, só em `text-xs` e `text-caption`). Sem preto nem branco (ver Color Strategy): o principal é `#f2f2f7`.
- Tracking apertado (-0,022em) só em `text-3xl` e `text-4xl`, definido no tema.
- Sem caixa alta decorativa nem eyebrows repetidos.

## Iconography

- Use `@lucide/angular` as the default icon set.
- Import only the standalone Lucide icons used by each Angular component.
- Icons are functional affordances, not decoration. Use them for navigation, actions, status, and compact tool identification.

## Copy

- Portuguese UI copy should be direct and friendly.
- Button labels must describe the action: `Salvar divisão`, `Atualizar lista`, `Remover`.
- Avoid generic productivity buzzwords. Name the thing the user can do.

## Accessibility

- Maintain WCAG AA contrast on dark surfaces.
- Keyboard focus must be visible on every interactive element.
- Do not rely on color alone for active, error, or loading states.
- Respect `prefers-reduced-motion`.

## Implementation Checklist

- Start new UI work from semantic Tailwind utilities, not hard-coded palette classes.
- Keep `@theme inline` as the bridge between shadcn preset CSS variables and Tailwind utilities.
- Search for hover movement utilities (`hover:-translate`, `hover:translate`, `hover:scale`) before shipping and remove them from buttons and cards unless deliberately justified.
- Search for bordered button classes (`border`, `border-*`) on button-like controls before shipping. Remove them unless the design explicitly needs that exception.
- Prefer existing shell, button, form, empty, error, and skeleton patterns.
- Before shipping a page, check desktop and mobile layouts.
- Search for banned patterns: `border-left` alert stripes, gradient text, decorative glassmorphism, cream body backgrounds, repeated eyebrow scaffolding, and huge product headings.
