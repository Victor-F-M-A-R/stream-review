# Integração TMDB — Stream Review

## Objetivo

O Stream Review agora consegue enriquecer o catálogo com a API do TMDB:

- posters oficiais;
- backdrops para o detalhe cinematográfico;
- sinopses em `pt-BR` quando disponíveis;
- ano, runtime de filmes, gêneros e IDs externos TMDB;
- cache local por 14 dias para evitar chamadas repetidas.

## Configuração

Crie uma chave em:

```text
https://www.themoviedb.org/settings/api
```

No `.env.local`, use uma destas opções:

```env
VITE_TMDB_READ_ACCESS_TOKEN=seu-read-access-token-v4
```

ou:

```env
VITE_TMDB_API_KEY=sua-api-key-v3
```

O Read Access Token v4 é preferido. Como este app ainda roda como frontend estático/Vite, qualquer variável `VITE_` entra no bundle do navegador. Para produção real, o próximo passo recomendado é mover chamadas TMDB para um backend/proxy server-side.

## Comandos

Validar credencial TMDB sem expor segredo:

```bash
npm run tmdb:check
```

Rodar qualidade geral:

```bash
npm test
npm run build
```

## Como funciona no app

- Na primeira abertura, se a chave TMDB existir, o app sincroniza o catálogo automaticamente.
- No Perfil, o botão **Atualizar catálogo TMDB** força nova tentativa.
- Ao importar histórico do TV Time, o app tenta completar itens criados/pendentes com dados do TMDB.
- Sem chave TMDB, o app continua funcionando com o catálogo seed e fallbacks visuais, sem imagem quebrada.

## Arquivos principais

- `src/tmdb.js` — cliente TMDB, cache, busca, detalhes, normalização e merge.
- `src/main.jsx` — orquestra sincronização automática/manual e pós-importação.
- `scripts/check-tmdb.mjs` — smoke test autenticado opcional da API.
- `.env.example` — variáveis esperadas.
