import assert from 'node:assert/strict';
import { titles } from '../src/data.js';

const urls = [];
for (const title of titles) {
  for (const field of ['poster', 'back']) {
    const url = title[field];
    assert.ok(url, `${title.name}.${field} está vazio`);
    urls.push({ label: `${title.name}.${field}`, url });
  }
}

for (const { label, url } of urls) {
  if (url.startsWith('data:image/')) continue;
  assert.match(url, /^https:\/\//, `${label} deve usar HTTPS ou data:image`);
  const response = await fetchWithRetry(url, 3);
  assert.ok(response.ok, `${label} falhou: HTTP ${response.status} ${url}`);
  const contentType = response.headers.get('content-type') || '';
  assert.ok(contentType.startsWith('image/'), `${label} não retornou imagem: ${contentType}`);
}

console.log(`Image checks OK: ${urls.length} imagens seed válidas, incluindo fallbacks locais.`);

async function fetchWithRetry(url, attempts) {
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      return await fetch(url, { method: 'GET', signal: AbortSignal.timeout(15000) });
    } catch (error) {
      lastError = error;
      if (i < attempts) await new Promise(resolve => setTimeout(resolve, 500 * i));
    }
  }
  throw lastError;
}
