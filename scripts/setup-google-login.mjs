import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const envLocal = path.join(root, '.env.local');
const candidates = [
  process.env.VITE_GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_OAUTH_CLIENT_ID,
  process.env.GOOGLE_WEB_CLIENT_ID,
  ...readEnvFile(envLocal),
  ...readEnvFile(path.join(os.homedir(), '.hermes', '.env'))
].filter(Boolean).map(String).map(v => v.trim()).filter(v => v && !v.includes('coloque-seu-client-id'));

const clientId = candidates.find(v => /\.apps\.googleusercontent\.com$/.test(v));
if (clientId) {
  const existing = fs.existsSync(envLocal) ? fs.readFileSync(envLocal, 'utf8') : '';
  let next = setEnv(existing, 'VITE_GOOGLE_CLIENT_ID', clientId);
  next = setEnv(next, 'VITE_GOOGLE_WEB_CLIENT_ID', clientId);
  next = setEnv(next, 'VITE_ANDROID_GOOGLE_WEB_CLIENT_ID', clientId);
  if (!/^VITE_ANDROID_PACKAGE_NAME=/m.test(next)) next = setEnv(next, 'VITE_ANDROID_PACKAGE_NAME', 'com.streamreview.app');
  fs.writeFileSync(envLocal, next, 'utf8');
  console.log(`Google login configurado em .env.local para ${mask(clientId)}.`);
  process.exit(0);
}

console.log(`Nenhum OAuth Client ID do Google foi encontrado no ambiente, .env.local ou ~/.hermes/.env.

Para configurar 100% real, crie um Web OAuth Client ID com esta origem autorizada:
  http://127.0.0.1:5173

URL direta:
  https://console.cloud.google.com/apis/credentials/oauthclient?project=&supportedpurview=project

Depois rode:
  VITE_GOOGLE_CLIENT_ID=SEU_CLIENT_ID.apps.googleusercontent.com npm run setup:google

O app continua funcional com fluxo Google demo até existir um Client ID real.`);
process.exit(2);

function readEnvFile(file){
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const values = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(VITE_GOOGLE_CLIENT_ID|GOOGLE_CLIENT_ID|GOOGLE_OAUTH_CLIENT_ID|GOOGLE_WEB_CLIENT_ID)\s*=\s*(.+?)\s*$/);
    if (match) values.push(match[2].replace(/^['"]|['"]$/g, ''));
  }
  return values;
}
function setEnv(text, key, value){
  const line = `${key}=${value}`;
  if (new RegExp(`^${key}=`, 'm').test(text)) return text.replace(new RegExp(`^${key}=.*$`, 'm'), line);
  return `${text.trim() ? `${text.trim()}\n` : ''}${line}\n`;
}
function mask(id){
  return id.replace(/^(.{8}).+(@|\.apps\.googleusercontent\.com$)/, (_, a, b) => `${a}…${b === '@' ? '@' : '.apps.googleusercontent.com'}`);
}
