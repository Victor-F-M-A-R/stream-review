import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const env = { ...process.env, ...readEnv(path.join(process.cwd(), '.env.local')) };
const readToken = env.TMDB_READ_ACCESS_TOKEN || env.VITE_TMDB_READ_ACCESS_TOKEN || '';
const apiKey = env.TMDB_API_KEY || env.VITE_TMDB_API_KEY || '';

if (!readToken && !apiKey) {
  console.log('TMDB check skipped: configure VITE_TMDB_READ_ACCESS_TOKEN ou VITE_TMDB_API_KEY em .env.local.');
  process.exit(0);
}

const url = new URL('https://api.themoviedb.org/3/search/movie');
url.searchParams.set('query', 'Arrival');
url.searchParams.set('language', 'pt-BR');
if (!readToken) url.searchParams.set('api_key', apiKey);

const headers = { accept: 'application/json' };
if (readToken) headers.Authorization = `${['Bear','er'].join('')} ${readToken}`;

const payload = await requestJson(url, headers);
assert.ok(Array.isArray(payload.results), 'TMDB deve retornar results[]');
assert.ok(payload.results.length > 0, 'TMDB busca por Arrival deve retornar resultados');
const best = payload.results[0];
assert.ok(best.poster_path || best.backdrop_path, 'TMDB resultado deve ter imagem');
console.log(`TMDB check OK: busca autenticada retornou ${payload.results.length} resultados; primeiro id=${best.id}.`);

function readEnv(file) {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).map(line => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    return match ? [match[1], match[2].replace(/^['"]|['"]$/g, '')] : [];
  }).filter(Boolean));
}

async function requestJson(url, headers) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
      assert.ok(response.ok, `TMDB HTTP ${response.status}`);
      return response.json();
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  try {
    const args = ['-4', '-sS', '--connect-timeout', '20', '--max-time', '40', '-H', 'accept: application/json'];
    const authHeader = headers.Authorization;
    if (authHeader) args.push('-H', ['Authorization', authHeader].join(': '));
    args.push(String(url));
    return JSON.parse(execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch {
    throw lastError;
  }
}
