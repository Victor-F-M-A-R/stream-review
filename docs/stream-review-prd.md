# PRD — Stream Review

> Status: Demo funcional v0.1
> Objetivo: alternativa familiar e melhorada ao TV Time, com importação de histórico e recomendações explicáveis.

## Problema
Usuários precisam preservar histórico de filmes/séries, marcar progresso, saber quando saem novos episódios/continuações e conversar sem spoilers. Com o encerramento do TV Time, a importação de dados é requisito crítico.

## Stack escolhida
React + Vite como demo PWA/mobile-first. CSS próprio para controle visual e menos dependências. LocalStorage para persistência local. Caminho futuro: Capacitor ou React Native/Expo.

## Escopo implementado na demo
- Home com continuar assistindo.
- Busca/catálogo com filtros.
- Detalhe de filme/série/episódio.
- Marcar filme/episódio assistido.
- Watchlist.
- Calendário de próximos episódios/continuações.
- Comunidade com anti-spoiler.
- Perfil, estatísticas e badges.
- Importador TV Time por JSON/CSV.
- Exportação de dados.
- Recomendações com motivo explicável.

## Critérios de aceite
- `npm test` passa.
- `npm run build` passa.
- Demo abre com `npm run dev`.
- Fluxo testável: importar → marcar episódio → ver recomendação → abrir review → exportar dados.

## Pós-demo
Backend real, login real, TMDb/TVMaze/JustWatch, push notifications, importador real de export TV Time, feed multiusuário, IA anti-spoiler e recomendações híbridas.
