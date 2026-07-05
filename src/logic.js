export const allEpisodes = (t) => t.seasons?.flatMap(s => s.episodes) || [];
export const progress = (t) => t.type === 'movie' ? (t.watched ? 100 : 0) : Math.round((allEpisodes(t).filter(e => e.watched).length / Math.max(1, allEpisodes(t).length)) * 100);
export const nextEpisode = (t) => allEpisodes(t).find(e => !e.watched) || null;
export const norm = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

export function stats(titles){
  const eps = titles.flatMap(allEpisodes).filter(e=>e.watched);
  const movies = titles.filter(t=>t.type==='movie' && t.watched);
  const shows = titles.filter(t=>t.type!=='movie' && allEpisodes(t).some(e=>e.watched));
  const genres = {};
  titles.forEach(t=>{ if(t.watched || t.rating>=4 || allEpisodes(t).some(e=>e.watched)) t.genres.forEach(g=>genres[g]=(genres[g]||0)+1); });
  const hours = Math.round((eps.reduce((s,e)=>s+e.runtime,0)+movies.reduce((s,t)=>s+(t.runtime||110),0))/60);
  const badges = ['Maratonista inicial']; if(movies.length>=2) badges.push('Cinéfila em dia'); if((genres['Ficção científica']||0)>=2) badges.push('Radar sci-fi'); if((genres.Drama||0)>=2) badges.push('Drama lover');
  return { watched: movies.length+shows.length, eps: eps.length, hours, genres, badges };
}

export function recommendations(titles, comments=[]){
  const liked={};
  titles.forEach(t=>{ const watched=t.watched || allEpisodes(t).some(e=>e.watched); const w=(t.rating||0)+(watched?2:0); if(w>0)t.genres.forEach(g=>liked[g]=(liked[g]||0)+w); });
  return titles.filter(t=>!t.watched && !(t.type!=='movie' && allEpisodes(t).every(e=>e.watched))).map(t=>{
    const genreScore=t.genres.reduce((s,g)=>s+(liked[g]||0),0);
    const social=comments.filter(c=>c.target===t.id).reduce((s,c)=>s+Math.min(10,c.likes/10),0);
    const match=Math.min(98, Math.max(52, Math.round(38+genreScore*3.2+social+(t.upcoming?.length?10:0)+(t.watchlist?8:0))));
    const g=t.genres.find(x=>liked[x]) || t.genres[0];
    return {...t, match, reason:`Combina com seu gosto por ${g.toLowerCase()}${t.upcoming?.length?' e tem alerta próximo':''}.`};
  }).sort((a,b)=>b.match-a.match);
}

export function upcoming(titles){ return titles.flatMap(t=>(t.upcoming||[]).map((u,i)=>({...u,id:`${t.id}-${i}`,titleId:t.id,title:t.name}))); }

export function visibleComment(c,titles){
  if(!c.spoiler) return true;
  for(const t of titles){ if(c.target===t.id) return t.watched || allEpisodes(t).some(e=>e.watched); const e=allEpisodes(t).find(x=>x.id===c.target); if(e) return !!e.watched; }
  return false;
}

export function importTvTime(raw, titles){
  const rows=parseRows(raw); const next=structuredClone(titles); let imported=0, created=0, conflicts=0; const notes=[];
  rows.forEach(r=>{ const name=r.title||r.name||r.show||r.movie; if(!name)return; let t=next.find(x=>norm(x.name)===norm(name)); if(!t){ conflicts++; created++; t=placeholder(name,r); next.push(t); notes.push(`Criado item pendente para ${name}.`); }
    if(r.rating) t.rating=Number(r.rating)||t.rating||0; const st=norm(r.status);
    if(t.type==='movie'){ if(['watched','visto','complete','completed','assistido'].includes(st)){t.watched=true;t.status='Assistido';} if(['watchlist','quero assistir','planned'].includes(st)) t.watchlist=true; }
    else if(t.seasons){ const sl=Number(r.season||0), el=Number(r.episode||0); t.seasons=t.seasons.map(s=>({...s,episodes:s.episodes.map(e=> sl&&el&&(e.season<sl||(e.season===sl&&e.number<=el)) ? {...e,watched:true}:e)})); t.status=st.includes('watch')?'Assistindo':t.status; }
    imported++; });
  return { titles: next, summary:{ id:`imp-${Date.now()}`, imported, created, conflicts, notes:notes.length?notes:['Todos os itens conhecidos foram conciliados.'], at:new Date().toLocaleString('pt-BR') } };
}
function parseRows(raw){ const text=String(raw||'').trim(); if(!text)return[]; try{const j=JSON.parse(text); return Array.isArray(j)?j:(j.items||j.titles||j.history||[]);}catch{return parseCsv(text);} }
function parseCsv(text){ const [h,...ls]=text.split(/\r?\n/).filter(Boolean); const heads=split(h); return ls.map(l=>Object.fromEntries(heads.map((x,i)=>[x.trim(),split(l)[i]?.trim()||'']))); }
function split(line){ const out=[]; let c='', q=false; for(const ch of line){ if(ch==='"'){q=!q;continue;} if(ch===','&&!q){out.push(c);c='';continue;} c+=ch;} out.push(c); return out; }
function placeholder(name,r){ const id=`imported-${norm(name).replace(/\s+/g,'-')}-${Date.now()}`; const movie=norm(r.type).includes('movie')||norm(r.type).includes('filme'); return {id,type:movie?'movie':'series',name,year:'—',platform:'A definir',genres:['Importado'],rating:Number(r.rating)||0,watchlist:true,watched:movie&&norm(r.status).includes('watched'),status:'Importado',poster:'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=500&q=80',back:'https://images.unsplash.com/photo-1517602302552-471fe67acf66?auto=format&fit=crop&w=900&q=80',overview:'Item importado do TV Time. Revise o match ao conectar o catálogo real.',seasons:movie?undefined:[{n:1,episodes:[{id:`${id}-e1`,season:1,number:1,name:'Episódio importado',watched:false,day:'importado',runtime:45}]}],upcoming:[]}; }
export function exportData(state){ const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='stream-review-export.json'; a.click(); URL.revokeObjectURL(a.href); }
