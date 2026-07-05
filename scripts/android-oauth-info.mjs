import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const env = readEnv(path.join(process.cwd(), '.env.local'));
const clientId = env.VITE_ANDROID_GOOGLE_WEB_CLIENT_ID || env.VITE_GOOGLE_WEB_CLIENT_ID || env.VITE_GOOGLE_CLIENT_ID || '';
const packageName = env.VITE_ANDROID_PACKAGE_NAME || 'com.streamreview.app';

console.log('Android OAuth — Stream Review');
console.log(`Package name: ${packageName}`);
console.log(`Web Client ID: ${mask(clientId) || '<não configurado>'}`);
console.log('Observação: OAuth Client Android no Google Cloud NÃO usa client secret. Ele usa package name + SHA-1.');

const keytool = findKeytool();
if (!keytool) {
  console.log('\nKeytool não encontrado. Instale JDK/Android Studio para gerar SHA-1 do debug/release keystore.');
  printConsoleHints(packageName);
  process.exit(0);
}

const debugKeystore = path.join(os.homedir(), '.android', 'debug.keystore');
if (!fs.existsSync(debugKeystore)) {
  console.log(`\nDebug keystore não encontrado em: ${debugKeystore}`);
  console.log('Ele normalmente é criado pelo Android Studio/Gradle no primeiro build Android.');
  printConsoleHints(packageName);
  process.exit(0);
}

const result = spawnSync(keytool, ['-list', '-v', '-alias', 'androiddebugkey', '-keystore', debugKeystore, '-storepass', 'android', '-keypass', 'android'], { encoding: 'utf8' });
const output = `${result.stdout}\n${result.stderr}`;
const sha1 = output.match(/SHA1:\s*([0-9A-F:]+)/i)?.[1] || '';
const sha256 = output.match(/SHA256:\s*([0-9A-F:]+)/i)?.[1] || '';
console.log(`\nDebug SHA-1: ${sha1 || '<não encontrado>'}`);
console.log(`Debug SHA-256: ${sha256 || '<não encontrado>'}`);
printConsoleHints(packageName, sha1);

function readEnv(file) {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).map(line => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    return match ? [match[1], match[2].replace(/^['"]|['"]$/g, '')] : [];
  }).filter(Boolean));
}
function findKeytool() {
  const names = process.platform === 'win32' ? ['keytool.exe', 'keytool'] : ['keytool'];
  const candidateDirs = [
    ...(process.env.PATH || '').split(path.delimiter),
    process.platform === 'win32' ? 'C:\\Program Files\\Java\\jre1.8.0_461\\bin' : '',
    process.platform === 'win32' ? 'C:\\Program Files (x86)\\Common Files\\Oracle\\Java\\javapath' : '',
    process.platform === 'win32' ? 'C:\\Program Files\\Android\\Android Studio\\jbr\\bin' : '',
  ].filter(Boolean);
  for (const dir of candidateDirs) {
    for (const name of names) {
      const full = path.join(dir, name);
      if (fs.existsSync(full)) return full;
    }
  }
  return '';
}
function mask(value) {
  if (!value) return '';
  return value.replace(/^(.{8}).+(\.apps\.googleusercontent\.com)$/i, '$1…$2');
}
function printConsoleHints(packageName, sha1 = '') {
  console.log('\nGoogle Cloud Console: https://console.cloud.google.com/apis/credentials');
  console.log('Crie também um OAuth Client do tipo Android com:');
  console.log(`- Package name: ${packageName}`);
  console.log(`- SHA-1: ${sha1 || '<SHA-1 do keystore que assina o APK/AAB>'}`);
  console.log('\nNo app Capacitor, o plugin usa o Web Client ID como webClientId; o Android Client ID serve para o Google validar assinatura/pacote.');
}
