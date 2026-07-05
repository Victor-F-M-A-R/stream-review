import assert from 'node:assert/strict';
import { titles, comments, sampleImport } from '../src/data.js';
import { recommendations, stats, nextEpisode, visibleComment, importTvTime, norm } from '../src/logic.js';
import { mergeTmdbTitle, normalizeTmdbTitle, tmdbImage } from '../src/tmdb.js';

const st = stats(titles);
assert.ok(st.watched >= 2, 'deve contar títulos vistos');
assert.ok(st.eps >= 4, 'deve contar episódios vistos');

const recs = recommendations(titles, comments);
assert.ok(recs.length > 0, 'recomendações não podem ser vazias');
assert.ok(recs[0].match >= recs.at(-1).match, 'recomendações devem vir ordenadas por compatibilidade');
assert.ok(recs[0].reason.includes('Combina'), 'recomendação deve ter motivo explicável');

const bear = titles.find(t => t.id === 'the-bear');
assert.equal(nextEpisode(bear).id, 'bear-2-2', 'próximo episódio deve respeitar progresso');

assert.equal(visibleComment({ target:'frieren-1-2', spoiler:true }, titles), false, 'comentário de episódio não visto deve ficar bloqueado');
assert.equal(visibleComment({ target:'dune-2', spoiler:false }, titles), true, 'review sem spoiler deve aparecer');

const report = importTvTime(JSON.stringify(sampleImport), titles);
assert.equal(report.summary.imported, sampleImport.length, 'importação JSON deve processar todos os itens');
assert.ok(report.titles.some(t => norm(t.name) === 'dark matter'), 'título desconhecido deve virar pendência importada');

const csv = importTvTime('title,type,status,rating\nPast Lives,movie,watched,5\nSeverance,series,watchlist,0', titles);
assert.equal(csv.summary.imported, 2, 'importação CSV deve funcionar');

const tmdbFixture = normalizeTmdbTitle({ id: 1, title: 'Arrival', media_type: 'movie' }, { id: 1, title: 'A Chegada', release_date: '2016-11-10', poster_path: '/poster.jpg', backdrop_path: '/back.jpg', overview: 'Sinopse TMDB em pt-BR.', runtime: 116, genres: [{ name: 'Ficção científica' }, { name: 'Drama' }] });
const merged = mergeTmdbTitle(titles.find(t => t.id === 'arrival'), tmdbFixture);
assert.equal(merged.tmdbId, 1, 'merge TMDB deve salvar id externo');
assert.equal(merged.poster, tmdbImage('/poster.jpg', 'w500'), 'merge TMDB deve usar poster remoto normalizado');
assert.equal(merged.overview, 'Sinopse TMDB em pt-BR.', 'merge TMDB deve atualizar sinopse');
assert.ok(merged.genres.includes('Ficção científica'), 'merge TMDB deve preservar gêneros úteis');

console.log('Smoke tests OK: recomendações, stats, anti-spoiler e importação TV Time funcionando.');
