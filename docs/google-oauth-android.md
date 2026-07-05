# Google OAuth — Stream Review

## Estado local

- Web Client ID: configurado em `.env.local`.
- Client secret: salvo somente em `.env.local`, sem prefixo `VITE_`, portanto não entra no bundle do Vite.
- Android package name: `com.streamreview.app`.
- Capacitor Android: criado em `android/`.
- Plugin Android/Web: `@capgo/capacitor-social-login`.

## Web login

No OAuth Client do tipo **Web application**, adicione em **Authorized JavaScript origins**:

```text
http://127.0.0.1:5173
http://localhost:5173
```

Sem esses origins, o Google retorna:

```text
Erro 401: invalid_client
no registered origin
```

## Android login

Android OAuth no Google Cloud **não usa client secret**. Crie também um OAuth Client do tipo **Android** com:

```text
Package name: com.streamreview.app
SHA-1: <SHA-1 do keystore que assina o APK/AAB>
```

O app usa o **Web Client ID** como `webClientId` no plugin nativo. O Android Client ID serve para o Google validar pacote + assinatura.

## Comandos

```bash
npm run setup:google
npm run android:info
npm run android:sync
npm run android:open
```

`npm run android:info` tenta localizar `keytool` e imprimir o SHA-1. Nesta máquina, `keytool` ainda não foi encontrado; instale JDK/Android Studio para gerar o SHA-1 automaticamente.
