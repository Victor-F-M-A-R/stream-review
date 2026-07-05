# Design System: Stream Review

## Design Language
App mobile-first com estética Apple/iOS: superfície clara, tipografia SF/system, navegação inferior translúcida, hierarquia limpa, poucas cores e forte sensação nativa. A estrutura deve ser familiar para usuários do TV Time, mas o acabamento visual deve parecer produto premium: menos ruído, mais respiro, controles consistentes e feedback imediato.

## Color Tokens
- `--canvas`: fundo iOS cinza-claro.
- `--surface`: painéis brancos translúcidos.
- `--card`: cartões brancos com hairline.
- `--ink`: texto principal quase preto.
- `--muted`: texto secundário em cinza frio.
- `--accent`: azul iOS para ações primárias.
- `--success`: verde iOS para progresso/importação concluída.
- `--gold`: notas/badges.

## Typography
Fonte do sistema Apple/SF Pro quando disponível, com fallback Segoe UI/system-ui. Headings em sentence case, tracking contido, sem cara de landing page IA. Números usam tabular figures.

## Components
App shell, bottom tabs, poster cards, episode cards, spoiler shields, import dialog, recommendation cards com motivo explícito, profile stats.

## Motion
Microinterações por transform/opacity e respeito a `prefers-reduced-motion`. Cards de filmes/séries usam elevação curta, zoom controlado de poster, glare sob ponteiro fino e press feedback hapticamente discreto. O detalhe aberto usa uma transição cinematográfica inspirada em apps mobile nativos: backdrop desfocado, poster focal, pills translúcidas e entrada assimétrica abaixo de 500ms.

## Layout
Mobile principal em 390–440px; desktop com app shell + painel lateral de detalhes.
