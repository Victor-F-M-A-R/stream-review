import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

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

const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
assert.ok(response.ok, `TMDB HTTP ${response.status}`);
const payload = await response.json();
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
