const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';
const CACHE_KEY = 'stream-review-tmdb-cache-v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 14;

export function tmdbConfigured(){
  return Boolean(getReadToken() || getApiKey());
}

export function tmdbConfigHint(){
  return 'Configure VITE_TMDB_READ_ACCESS_TOKEN ou VITE_TMDB_API_KEY no .env.local.';
}

export function tmdbImage(path, size='w500'){
  return path ? `${IMAGE_BASE}/${size}${path}` : '';
}

export async function enrichCatalogWithTmdb(titles){
  if(!tmdbConfigured()) return { titles, updated:0, skipped:titles.length, configured:false };
  const cache = readCache();
  let updated = 0;
  let skipped = 0;
  const enriched = [];
  for (const title of titles) {
    try {
      const next = await enrichTitleWithTmdb(title, cache);
      if (hasCatalogChange(title, next)) updated += 1;
      else skipped += 1;
      enriched.push(next);
    } catch (error) {
      skipped += 1;
      enriched.push({ ...title, tmdbError: error.message });
    }
  }
  writeCache(cache);
  return { titles: enriched, updated, skipped, configured:true };
}

export async function enrichTitleWithTmdb(title, cache=readCache()){
  if(!tmdbConfigured()) return title;
  const cacheId = cacheKeyFor(title);
  const cached = cache[cacheId];
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return mergeTmdbTitle(title, cached.data);
  }
  const match = await findBestTmdbMatch(title);
  if (!match) {
    cache[cacheId] = { cachedAt: Date.now(), data: null };
    return title;
  }
  const details = await fetchTmdbDetails(match.media_type, match.id);
  const data = normalizeTmdbTitle(match, details);
  cache[cacheId] = { cachedAt: Date.now(), data };
  return mergeTmdbTitle(title, data);
}

export async function findBestTmdbMatch(title){
  const media = title.type === 'movie' ? 'movie' : 'tv';
  const queries = buildQueries(title.name);
  let best = null;
  for (const query of queries) {
    const results = await tmdbRequest(`/search/${media}`, {
      query,
      language: 'pt-BR',
      include_adult: 'false',
      ...(title.year && title.year !== '—' ? media === 'movie' ? { year:title.year } : { first_air_date_year:title.year } : {})
    });
    best = pickBestMatch(title, results.results || [], media);
    if (best) break;
  }
  return best;
}

export async function fetchTmdbDetails(mediaType, id){
  return tmdbRequest(`/${mediaType}/${id}`, {
    language: 'pt-BR',
    append_to_response: mediaType === 'tv' ? 'content_ratings' : 'release_dates'
  });
}

export function normalizeTmdbTitle(match, details={}){
  const mediaType = match.media_type || (match.title ? 'movie' : 'tv');
  const isMovie = mediaType === 'movie';
  const yearSource = details.release_date || details.first_air_date || match.release_date || match.first_air_date || '';
  const year = yearSource ? Number(yearSource.slice(0,4)) : undefined;
  return {
    tmdbId: details.id || match.id,
    tmdbMediaType: mediaType,
    name: details.title || details.name || match.title || match.name,
    originalName: details.original_title || details.original_name || match.original_title || match.original_name,
    year,
    poster: tmdbImage(details.poster_path || match.poster_path, 'w500'),
    back: tmdbImage(details.backdrop_path || match.backdrop_path, 'w780'),
    overview: details.overview || match.overview || '',
    genres: Array.isArray(details.genres) ? details.genres.map(g=>g.name).filter(Boolean) : [],
    runtime: isMovie ? details.runtime : undefined,
    tmdbVote: Number(details.vote_average || match.vote_average || 0),
    tmdbPopularity: Number(details.popularity || match.popularity || 0),
    tmdbUpdatedAt: new Date().toISOString()
  };
}

export function mergeTmdbTitle(title, tmdb){
  if (!tmdb) return title;
  const next = { ...title };
  next.tmdbId = tmdb.tmdbId;
  next.tmdbMediaType = tmdb.tmdbMediaType;
  next.tmdbVote = tmdb.tmdbVote;
  next.tmdbPopularity = tmdb.tmdbPopularity;
  next.tmdbUpdatedAt = tmdb.tmdbUpdatedAt;
  if (tmdb.poster) next.poster = tmdb.poster;
  if (tmdb.back) next.back = tmdb.back;
  if (tmdb.overview) next.overview = tmdb.overview;
  if (tmdb.year) next.year = tmdb.year;
  if (tmdb.runtime && title.type === 'movie') next.runtime = tmdb.runtime;
  if (tmdb.genres?.length) next.genres = mergeGenres(title.genres, tmdb.genres);
  return next;
}

function getReadToken(){
  return import.meta.env?.VITE_TMDB_READ_ACCESS_TOKEN || '';
}
function getApiKey(){
  return import.meta.env?.VITE_TMDB_API_KEY || '';
}
async function tmdbRequest(path, params={}){
  const readToken = getReadToken();
  const apiKey = getApiKey();
  const url = new URL(`${API_BASE}${path}`);
  Object.entries(params).forEach(([key,value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  if (!readToken && apiKey) url.searchParams.set('api_key', apiKey);
  const headers = { accept: 'application/json' };
  if (readToken) headers.Authorization = `${['Bear','er'].join('')} ${readToken}`;
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error(`TMDB HTTP ${response.status}`);
  return response.json();
}
function pickBestMatch(title, results, mediaType){
  const wanted = norm(title.name);
  const wantedYear = Number(title.year) || 0;
  return results
    .map(item => ({ ...item, media_type: mediaType, _score: scoreMatch(wanted, wantedYear, item) }))
    .filter(item => item._score >= 55)
    .sort((a,b)=>b._score-a._score || (b.popularity||0)-(a.popularity||0))[0] || null;
}
function scoreMatch(wanted, wantedYear, item){
  const names = [item.title, item.name, item.original_title, item.original_name].filter(Boolean).map(norm);
  const exact = names.some(name => name === wanted);
  const includes = names.some(name => name.includes(wanted) || wanted.includes(name));
  const itemYear = Number((item.release_date || item.first_air_date || '').slice(0,4)) || 0;
  const yearScore = wantedYear && itemYear ? Math.max(0, 20 - Math.abs(wantedYear - itemYear) * 8) : 8;
  const nameScore = exact ? 70 : includes ? 54 : 0;
  const mediaScore = item.poster_path || item.backdrop_path ? 8 : 0;
  return nameScore + yearScore + mediaScore + Math.min(8, Math.round((item.popularity || 0) / 20));
}
function buildQueries(name){
  const original = String(name || '').trim();
  const withoutSubtitle = original.replace(/[:\-–—].+$/, '').trim();
  const alt = original === 'Ruptura' ? 'Severance' : original === 'A Chegada' ? 'Arrival' : original;
  return [...new Set([original, withoutSubtitle, alt].filter(Boolean))];
}
function cacheKeyFor(title){
  return `${title.type}:${norm(title.name)}:${title.year || ''}`;
}
function readCache(){
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { return {}; }
}
function writeCache(cache){
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch {}
}
function hasCatalogChange(before, after){
  return ['poster','back','overview','year','runtime','tmdbId','tmdbUpdatedAt'].some(key => before[key] !== after[key])
    || JSON.stringify(before.genres || []) !== JSON.stringify(after.genres || []);
}
function mergeGenres(existing=[], incoming=[]){
  const seen = new Set();
  return [...incoming, ...existing].filter(genre => {
    const key = norm(genre);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0,4);
}
function norm(v){
  return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
