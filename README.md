# Stream Review Demo

Demo mobile-first de app para acompanhar filmes/séries/animes, importar dados do TV Time e receber recomendações explicáveis.

## Rodar

```bash
npm install --ignore-scripts
npm run dev
```

Abra o endereço do Vite, normalmente `http://127.0.0.1:5173`.

## Validar

```bash
npm test
npm run build
```

## Fluxos implementados
- Tracking de filmes/séries/animes.
- Marcar episódios/filmes como assistidos.
- Watchlist.
- Calendário.
- Reviews/comunidade com anti-spoiler.
- Importador TV Time JSON/CSV.
- Exportação de dados.
- Recomendações com base em notas, gêneros, reviews e histórico.
- Menu com ícones Phosphor premium.
- Login com Google via Google Identity Services, pronto para Client ID real.
- Integração TMDB opcional para posters, backdrops, sinopses e metadados reais.

## Catálogo real via TMDB

Para enriquecer filmes/séries/animes com a API do TMDB, preencha uma das variáveis no `.env.local`:

```bash
VITE_TMDB_READ_ACCESS_TOKEN=seu-read-access-token-v4
# ou
VITE_TMDB_API_KEY=sua-api-key-v3
```

Valide a credencial sem expor segredo:

```bash
npm run tmdb:check
```

Com a chave configurada, o app sincroniza o catálogo ao abrir, oferece o botão **Atualizar catálogo TMDB** no Perfil e tenta completar itens importados do TV Time. Sem chave, o app mantém o catálogo seed e fallbacks visuais seguros.

Detalhes: `docs/tmdb-integration.md`.

## Google login real

1. Crie um OAuth Client ID no Google Cloud Console.
2. Em `Authorized JavaScript origins`, adicione:

```text
http://127.0.0.1:5173
http://localhost:5173
```

3. Se você já tem o Client ID em alguma variável (`VITE_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_ID` ou `GOOGLE_WEB_CLIENT_ID`), rode:

```bash
npm run setup:google
```

O script também procura em `.env.local` e `~/.hermes/.env` e configura `.env.local` automaticamente.

4. Se ainda não tem Client ID, copie `.env.example` para `.env.local` e preencha:

```bash
VITE_GOOGLE_CLIENT_ID=seu-client-id.apps.googleusercontent.com
```

5. Reinicie `npm run dev`.

Sem esse Client ID, a demo mostra um botão “Testar fluxo Google demo” para validar a interface sem guardar tokens.

Se o Google mostrar `Erro 401: invalid_client` com `no registered origin`, o Client ID está correto, mas os origins acima ainda não foram registrados no OAuth Client Web.

## Android / Capacitor

O projeto também está preparado como app Android via Capacitor:

```bash
npm run android:sync
npm run android:info
npm run android:open
```

Package name Android:

```text
com.streamreview.app
```

Para Google Login no Android, crie um OAuth Client do tipo Android no Google Cloud com esse package name e o SHA-1 do keystore que assina o APK/AAB. O Android Client não usa client secret; o app usa o Web Client ID como `webClientId` no plugin nativo.

Detalhes: `docs/google-oauth-android.md`.

## Nota
Familiar para usuários do TV Time, mas sem copiar marca, logo, assets proprietários ou UI pixel-perfect.
