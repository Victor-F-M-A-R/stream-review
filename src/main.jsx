import React, {useEffect, useMemo, useRef, useState} from 'react';
import { createRoot } from 'react-dom/client';
import { CalendarBlank, ChatsTeardrop, FilmSlate, GoogleLogo, HouseSimple, MagnifyingGlass, SignOut, UserCircle } from '@phosphor-icons/react';
import { titles as seedTitles, comments as seedComments, user, sampleImport } from './data.js';
import { allEpisodes, nextEpisode, progress, stats, recommendations, upcoming, visibleComment, importTvTime, exportData } from './logic.js';
import { SafeImage } from './media.jsx';
import { GOOGLE_WEB_CLIENT_ID, getAuthPlatform, logoutNativeGoogle, profileFromGoogleCredential, signInWithNativeGoogle } from './googleAuth.js';
import { enrichCatalogWithTmdb, tmdbConfigHint, tmdbConfigured } from './tmdb.js';
import './styles.css';

const KEY='stream-review-v1';
const GOOGLE_CLIENT_ID = GOOGLE_WEB_CLIENT_ID;
const tabs=[['home','Início',HouseSimple],['search','Buscar',MagnifyingGlass],['calendar','Agenda',CalendarBlank],['community','Reviews',ChatsTeardrop],['profile','Perfil',UserCircle]];
const clone=()=>({user,titles:seedTitles,comments:seedComments,imports:[],toast:'Demo pronta: importe TV Time, marque episódios e veja recomendações.'});
function load(){try{const base=clone();const saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(Array.isArray(saved.titles)){saved.titles=saved.titles.map(t=>{const fresh=base.titles.find(x=>x.id===t.id);if(!fresh)return t;const keepRemote=Boolean(t.tmdbId);return {...fresh,...t,poster:keepRemote?(t.poster||fresh.poster):fresh.poster,back:keepRemote?(t.back||fresh.back):fresh.back,overview:keepRemote?(t.overview||fresh.overview):fresh.overview};});}return {...base,...saved}}catch{return clone()}}

function loadGoogleIdentity(){
  return new Promise((resolve,reject)=>{
    if(window.google?.accounts?.id) return resolve(window.google);
    const existing=document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if(existing){ existing.addEventListener('load',()=>resolve(window.google),{once:true}); existing.addEventListener('error',reject,{once:true}); return; }
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    script.defer=true;
    script.onload=()=>resolve(window.google);
    script.onerror=()=>reject(new Error('Não foi possível carregar o Google Identity Services.'));
    document.head.appendChild(script);
  });
}

function canUseFineMotion(){
  return typeof window !== 'undefined'
    && window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function tiltCard(e){
  if(!canUseFineMotion()) return;
  const el=e.currentTarget;
  const rect=el.getBoundingClientRect();
  const px=(e.clientX-rect.left)/rect.width;
  const py=(e.clientY-rect.top)/rect.height;
  const ry=(px-.5)*5.5;
  const rx=(.5-py)*5.5;
  el.classList.add('is-tilting');
  el.style.setProperty('--spot-x', `${Math.round(px*100)}%`);
  el.style.setProperty('--spot-y', `${Math.round(py*100)}%`);
  el.style.transform=`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
}
function settleCard(e){
  const el=e.currentTarget;
  el.classList.remove('is-tilting','is-pressing');
  el.style.transform='';
}
function pressCard(e){ if(canUseFineMotion()) e.currentTarget.classList.add('is-pressing'); }
function releaseCard(e){ e.currentTarget.classList.remove('is-pressing'); }
function motionProps(index=0){
  return {style:{'--i':Math.min(index,10)},onPointerMove:tiltCard,onPointerLeave:settleCard,onPointerDown:pressCard,onPointerUp:releaseCard,onPointerCancel:settleCard};
}
function mergeCatalogById(current,enriched){
  const byId = new Map(enriched.map(t=>[t.id,t]));
  return current.map(t=>byId.get(t.id)||t);
}
function hasCatalogDiff(a,b){
  return JSON.stringify(a.map(t=>({id:t.id,poster:t.poster,back:t.back,overview:t.overview,year:t.year,runtime:t.runtime,genres:t.genres,tmdbId:t.tmdbId}))) !== JSON.stringify(b.map(t=>({id:t.id,poster:t.poster,back:t.back,overview:t.overview,year:t.year,runtime:t.runtime,genres:t.genres,tmdbId:t.tmdbId})));
}
function App(){
  const [state,setState]=useState(load); const [tab,setTab]=useState('home'); const [q,setQ]=useState(''); const [type,setType]=useState('all'); const [selected,setSelected]=useState('the-bear'); const [modal,setModal]=useState(null);
  const [catalogStatus,setCatalogStatus]=useState(tmdbConfigured()?'TMDB pronto para sincronizar catálogo.':'TMDB offline: configure a chave para catálogo completo.');
  const screenRef = useRef(null);
  useEffect(()=>localStorage.setItem(KEY,JSON.stringify(state)),[state]);
  useEffect(()=>{ if (screenRef.current) screenRef.current.scrollTop = 0; },[tab]);
  const st=useMemo(()=>stats(state.titles),[state.titles]); const recs=useMemo(()=>recommendations(state.titles,state.comments),[state.titles,state.comments]); const ups=useMemo(()=>upcoming(state.titles),[state.titles]); const current=state.titles.find(t=>t.id===selected)||state.titles[0];
  const refreshCatalog=async(source='manual',inputTitles=state.titles)=>{
    if(!tmdbConfigured()){const message=tmdbConfigHint();setCatalogStatus(message);if(source==='manual')toast(message);return {updated:0,configured:false};}
    setCatalogStatus('Sincronizando imagens, sinopses e metadados do TMDB...');
    try{
      const result=await enrichCatalogWithTmdb(inputTitles);
      setState(s=>{const merged=mergeCatalogById(s.titles,result.titles);return hasCatalogDiff(s.titles,merged)?{...s,titles:merged,toast:result.updated?`TMDB atualizou ${result.updated} títulos do catálogo.`:s.toast}:s});
      setCatalogStatus(result.updated?`TMDB sincronizado: ${result.updated} títulos atualizados.`:'TMDB sincronizado: catálogo já estava atualizado.');
      return result;
    }catch(error){const message=`Falha ao sincronizar TMDB: ${error.message}`;setCatalogStatus(message);if(source==='manual')toast(message);return {updated:0,error};}
  };
  useEffect(()=>{ if(tmdbConfigured()) refreshCatalog('auto', state.titles); },[]);
  const patch=(id,fn)=>setState(s=>({...s,titles:s.titles.map(t=>t.id===id?fn(t):t)}));
  const toast=(m)=>setState(s=>({...s,toast:m}));
  const open=(id)=>{setSelected(id);setModal('details')};
  const watch=(id)=>{patch(id,t=>({...t,watchlist:!t.watchlist}));toast('Lista atualizada.');};
  const markMovie=(id)=>{patch(id,t=>({...t,watched:!t.watched,status:!t.watched?'Assistido':'Na lista'}));toast('Filme atualizado e reviews recalculadas.');};
  const rate=(id,n)=>{patch(id,t=>({...t,rating:n}));toast(`Nota ${n}/5 salva. Recomendações atualizadas.`);};
  const markEp=(tid,eid)=>{patch(tid,t=>({...t,status:'Assistindo',seasons:t.seasons.map(s=>({...s,episodes:s.episodes.map(e=>e.id===eid?{...e,watched:!e.watched}:e)}))}));toast('Progresso salvo. Comentários desse ponto foram liberados.');};
  const addComment=(target,text,spoiler=false)=>{if(!text.trim())return; setState(s=>({...s,comments:[{id:`c${Date.now()}`,user:s.user.name,avatar:s.user.avatar,target,spoiler,likes:0,text:text.trim()},...s.comments],toast:'Review publicada com filtro anti-spoiler.'}))};
  const doImport=async(raw)=>{const r=importTvTime(raw,state.titles); setState(s=>({...s,titles:r.titles,imports:[r.summary,...s.imports],toast:`Importação: ${r.summary.imported} itens, ${r.summary.conflicts} conflitos.`})); if(tmdbConfigured()){const tmdb=await refreshCatalog('import',r.titles);return {...r.summary,tmdbUpdated:tmdb.updated||0};} return r.summary;};
  const reset=()=>{localStorage.removeItem(KEY);setState(clone());setTab('home');toast('Demo resetada.');};
  const signInGoogle=(account)=>{setState(s=>({...s,user:{...s.user,...account}}));setModal(null);toast(`Conta Google conectada: ${account.email||account.name}.`);};
  const signOutGoogle=()=>{logoutNativeGoogle();window.google?.accounts?.id?.disableAutoSelect?.();setState(s=>({...s,user}));toast('Você saiu da conta Google.');};
  return <div className="page"><main className="phone"><Header onImport={()=>setModal('import')} onAuth={()=>setModal('auth')} user={state.user}/><div className="toast">{state.toast}</div><section className="screen" ref={screenRef}>
    {tab==='home'&&<Home st={st} titles={state.titles} recs={recs} ups={ups} open={open} watch={watch} markMovie={markMovie} markEp={markEp} onImport={()=>setModal('import')} catalogStatus={catalogStatus}/>} 
    {tab==='search'&&<Search titles={state.titles} q={q} setQ={setQ} type={type} setType={setType} open={open} watch={watch} markMovie={markMovie} rate={rate}/>} 
    {tab==='calendar'&&<Calendar ups={ups} titles={state.titles} open={open}/>} 
    {tab==='community'&&<Community titles={state.titles} comments={state.comments} open={open} addComment={addComment}/>} 
    {tab==='profile'&&<Profile user={state.user} st={st} imports={state.imports} state={state} reset={reset} onImport={()=>setModal('import')} onAuth={()=>setModal('auth')} onSignOut={signOutGoogle} onRefreshCatalog={()=>refreshCatalog('manual')} catalogStatus={catalogStatus}/>} 
  </section><Nav tab={tab} setTab={setTab}/></main><aside className="side"><Detail t={current} comments={state.comments} watch={watch} markMovie={markMovie} rate={rate} markEp={markEp} addComment={addComment}/></aside>{modal==='details'&&<Dialog close={()=>setModal(null)}><Detail t={current} comments={state.comments} watch={watch} markMovie={markMovie} rate={rate} markEp={markEp} addComment={addComment}/></Dialog>}{modal==='import'&&<Import close={()=>setModal(null)} doImport={doImport}/>} {modal==='auth'&&<Auth close={()=>setModal(null)} onGoogleUser={signInGoogle}/>}</div>
}
function Header({user,onImport,onAuth}){return <header><div className="brand"><b>SR</b><div><h1>Stream Review</h1><p>{user.provider?.startsWith('google')?`Conectado como ${user.name}`:'Biblioteca, reviews e alertas'}</p></div></div><button onClick={onImport}>Importar TV Time</button><button className="account-btn" onClick={onAuth} aria-label="Entrar ou gerenciar conta Google">{user.picture?<SafeImage src={user.picture} title={user.name} type="profile" alt=""/>:user.avatar}</button></header>}
function Nav({tab,setTab}){return <nav>{tabs.map(([id,label,Icon])=><button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}><Icon className="tab-icon" size={22} weight={tab===id?'fill':'regular'} aria-hidden="true"/><b>{label}</b></button>)}</nav>}
function Home({st,titles,recs,ups,open,watch,markMovie,markEp,onImport,catalogStatus}){
  const cont=titles.filter(t=>t.type!=='movie'&&nextEpisode(t));
  return <div className="stack"><section className="hero"><span>Importação TV Time + TMDB pronta</span><h2>Sua biblioteca continua aqui.</h2><p>Filmes, séries, episódios, reviews e alertas em uma experiência mais limpa, rápida e confortável.</p><small className="catalog-status">{catalogStatus}</small><div><button className="primary" onClick={onImport}>Importar histórico</button><a className="ghost" href="#continue">Ver próximos</a></div><Metrics st={st}/></section><Block title="Continue de onde parou" sub="próximo episódio"><div className="rail" id="continue">{cont.map((t,i)=>{const n=nextEpisode(t);return <button className="episode motion-card" key={t.id} onClick={()=>open(t.id)} {...motionProps(i)}><SafeImage src={t.poster} title={t.name} type={t.type}/><div><b>{t.name}</b><span>S{n.season}E{n.number} · {n.name}</span><small>{n.day}</small></div></button>})}</div></Block><Block title="Recomendações inteligentes" sub="com motivo"><div className="recs">{recs.slice(0,4).map((r,i)=><button className="rec motion-card" key={r.id} onClick={()=>open(r.id)} {...motionProps(i)}><SafeImage src={r.poster} title={r.name} type={r.type}/><div><b>{r.name}</b><strong>{r.match}% compatível</strong><p>{r.reason}</p></div></button>)}</div></Block><Block title="Sua lista" sub="watchlist"><div className="grid small">{titles.filter(t=>t.watchlist).slice(0,6).map((t,i)=><Card key={t.id} t={t} open={open} watch={watch} markMovie={markMovie} index={i}/>)}</div></Block><Block title="Próximos lançamentos" sub="alertas"><Timeline ups={ups.slice(0,5)} open={open}/></Block></div>
}
function Search({titles,q,setQ,type,setType,open,watch,markMovie,rate}){
  const list=titles.filter(t=>(type==='all'||t.type===type)&&`${t.name} ${t.genres.join(' ')} ${t.platform}`.toLowerCase().includes(q.toLowerCase()));
  return <div className="stack"><section className="panel"><label>Buscar filmes, séries e animes</label><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Ex: ficção, drama, The Bear..."/><div className="filters">{[['all','Tudo'],['series','Séries'],['movie','Filmes'],['anime','Anime']].map(x=><button className={type===x[0]?'on':''} onClick={()=>setType(x[0])} key={x[0]}>{x[1]}</button>)}</div></section><div className="grid">{list.map((t,i)=><Card key={t.id} t={t} open={open} watch={watch} markMovie={markMovie} rate={rate} index={i}/>)}</div></div>
}
function Calendar({ups,titles,open}){
  return <div className="stack"><section className="panel hero-lite"><span>Agenda inteligente</span><h2>{ups.length} alertas configurados</h2><p>Novos episódios, temporadas, filmes da watchlist e continuações ficam juntos aqui.</p></section><Block title="Esta semana" sub="baseado na lista"><Timeline ups={ups} open={open}/></Block><Block title="Séries acompanhadas" sub="status">{titles.filter(t=>t.type!=='movie').map((t,i)=>{const n=nextEpisode(t);return <button className="show motion-card" key={t.id} onClick={()=>open(t.id)} {...motionProps(i)}><SafeImage src={t.poster} title={t.name} type={t.type}/><div><b>{t.name}</b><span>{n?`Próximo S${n.season}E${n.number} · ${n.day}`:'Você está em dia'}</span></div><strong>{progress(t)}%</strong></button>})}</Block></div>
}
function Community({titles,comments,open,addComment}){const [txt,setTxt]=useState('');const target=titles.find(t=>t.watched)||titles[0];return <div className="stack"><section className="panel"><h2>Comunidade sem spoiler</h2><p>Reviews de episódios não assistidos ficam bloqueadas por padrão.</p><textarea value={txt} onChange={e=>setTxt(e.target.value)} placeholder={`Review sobre ${target.name}...`}/><button className="primary full" onClick={()=>{addComment(target.id,txt,false);setTxt('')}}>Publicar review</button></section><div className="comments">{comments.map(c=>{const title=findTitle(c.target,titles);const ok=visibleComment(c,titles);return <article className={ok?'comment':'comment locked'} key={c.id}><div><i>{c.avatar}</i><b>{c.user}</b><small>{title?.name||'Título'}</small></div><p>{ok?c.text:'Comentário oculto: marque o episódio/título como assistido para liberar.'}</p><footer><button>♡ {c.likes}</button>{title&&<button onClick={()=>open(title.id)}>Abrir</button>}{c.spoiler&&<span>spoiler seguro</span>}</footer></article>})}</div></div>}
function Profile({user,st,imports,state,reset,onImport,onAuth,onSignOut,onRefreshCatalog,catalogStatus}){const genres=Object.entries(st.genres).sort((a,b)=>b[1]-a[1]).slice(0,4);return <div className="stack"><section className="profile"><div>{user.picture?<SafeImage src={user.picture} title={user.name} type="profile" alt=""/>:user.avatar}</div><h2>{user.name}</h2><p>{user.email?`${user.email} · ${user.bio}`:user.bio}</p><Metrics st={st}/></section><Block title="Badges" sub="gamificação"><div className="badges">{st.badges.map(b=><span key={b}>{b}</span>)}</div></Block><Block title="Gêneros favoritos" sub="recomendações">{genres.map(([g,c])=><p className="bar" key={g}><span>{g}</span><i><b style={{width:`${Math.min(100,c*22)}%`}}/></i><em>{c}</em></p>)}</Block><section className="actions"><button className="primary" onClick={onImport}>Importar TV Time</button><button className="ghost" onClick={onRefreshCatalog}>Atualizar catálogo TMDB</button><p className="catalog-status full">{catalogStatus}</p><button className="ghost" onClick={onAuth}><GoogleLogo size={18} weight="bold"/> {user.provider?.startsWith('google')?'Conta Google':'Entrar com Google'}</button>{user.provider?.startsWith('google')&&<button className="ghost" onClick={onSignOut}><SignOut size={18}/> Sair</button>}<button className="ghost" onClick={()=>exportData(state)}>Exportar dados</button><button className="danger" onClick={reset}>Resetar demo</button></section><Block title="Importações" sub="relatórios">{imports.length?imports.map(r=><p className="report" key={r.id}><b>{r.imported} importados</b><span>{r.conflicts} conflitos{r.tmdbUpdated?` · ${r.tmdbUpdated} atualizados no TMDB`:''} · {r.at}</span></p>):<p className="muted">Nenhuma importação ainda.</p>}</Block></div>}
function Detail({t,comments,watch,markMovie,rate,markEp,addComment}){
  const [txt,setTxt]=useState('');
  const cs=comments.filter(c=>c.target===t.id||allEpisodes(t).some(e=>e.id===c.target));
  const next=t.type!=='movie'?nextEpisode(t):null;
  const stateLabel=t.type==='movie'?(t.watched?'Assistido':'Na watchlist'):(next?`Próximo S${next.season}E${next.number}`:'Você está em dia');
  return <div className="detail"><section className="detailTop" style={{'--bgimg':`url(${t.back||t.poster})`}}><div className="cinemaPills"><span>{typeLabel(t.type)} · {t.platform}</span><em>{t.rating?`★ ${t.rating}/5`:stateLabel}</em></div><h2 className="cinemaTitle" aria-hidden="true">{t.name}</h2><div className="posterStage"><SafeImage src={t.poster} title={t.name} type={t.type}/></div></section><div className="detailActions"><button className="primary" onClick={()=>t.type==='movie'?markMovie(t.id):watch(t.id)}>{t.type==='movie'?(t.watched?'Desmarcar':'Marcar visto'):(t.watchlist?'Na lista':'Adicionar')}</button><button className="ghost" onClick={()=>watch(t.id)}>{t.watchlist?'Remover lista':'Quero ver'}</button></div><div className="detailCopy"><h2>{t.name}</h2><p>{t.overview}</p><small>{t.year} · {t.genres.join(' · ')} · {t.status}</small></div><div className="stars" aria-label="Avaliar título">{[1,2,3,4,5].map(n=><button aria-label={`Dar ${n} estrelas`} className={t.rating>=n?'filled':''} onClick={()=>rate(t.id,n)} key={n}>★</button>)}</div>{t.type!=='movie'&&<Block title="Episódios" sub={`${progress(t)}% concluído`}>{t.seasons.map(s=><div className="season" key={s.n}><h3>Temporada {s.n}</h3>{s.episodes.map(e=><button className={e.watched?'ep watched':'ep'} key={e.id} onClick={()=>markEp(t.id,e.id)}><span>{e.watched?'✓':e.number}</span><div><b>S{e.season}E{e.number} · {e.name}</b><small>{e.day} · {e.runtime}min</small></div></button>)}</div>)}</Block>}<Block title="Reviews" sub="anti-spoiler"><textarea value={txt} onChange={e=>setTxt(e.target.value)} placeholder="Escreva uma review..."/><button className="primary full" onClick={()=>{addComment(t.id,txt,t.type!=='movie');setTxt('')}}>Publicar</button>{cs.slice(0,4).map(c=><article className={visibleComment(c,[t])?'comment mini':'comment mini locked'} key={c.id}><div><i>{c.avatar}</i><b>{c.user}</b></div><p>{visibleComment(c,[t])?c.text:'Bloqueado até você assistir este ponto.'}</p></article>)}</Block></div>
}
function Import({close,doImport}){const [raw,setRaw]=useState(JSON.stringify(sampleImport,null,2));const [rep,setRep]=useState(null);const [busy,setBusy]=useState(false);const process=async()=>{setBusy(true);try{setRep(await doImport(raw));}finally{setBusy(false);}};return <div className="backdrop"><section className="modal"><button className="x" onClick={close}>×</button><span>Feature essencial</span><h2>Importar histórico do TV Time</h2><p>Cole JSON/CSV exportado ou use o exemplo. A demo faz match por título e cria pendências quando não encontra equivalência, depois tenta completar imagens e sinopses no TMDB.</p><textarea className="code" value={raw} onChange={e=>setRaw(e.target.value)}/><div className="detailActions"><button className="primary" onClick={process} disabled={busy}>{busy?'Processando...':'Processar importação'}</button><button className="ghost" onClick={close}>Fechar</button></div>{rep&&<p className="importReport"><b>{rep.imported} itens importados</b><span>{rep.conflicts} conflitos · {rep.created} criados{rep.tmdbUpdated?` · ${rep.tmdbUpdated} atualizados no TMDB`:''}. {rep.notes.join(' ')}</span></p>}</section></div>}
function Auth({close,onGoogleUser}){
  const googleRef=useRef(null);
  const [platform,setPlatform]=useState('web');
  const [status,setStatus]=useState(GOOGLE_CLIENT_ID?'Preparando login Google...':'Configure VITE_GOOGLE_CLIENT_ID para login Google real.');
  const isNative=platform!=='web';
  useEffect(()=>{let alive=true;getAuthPlatform().then(p=>{if(alive)setPlatform(p)});return()=>{alive=false}},[]);
  useEffect(()=>{let alive=true;if(!GOOGLE_CLIENT_ID||isNative)return;loadGoogleIdentity().then((google)=>{if(!alive)return;google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:(response)=>{try{onGoogleUser(profileFromGoogleCredential(response.credential))}catch(error){setStatus(`Falha ao ler conta Google: ${error.message}`)}}});if(googleRef.current){google.accounts.id.renderButton(googleRef.current,{theme:'outline',size:'large',shape:'pill',text:'signin_with',width:320});setStatus('Escolha sua conta Google para entrar.')}}).catch(error=>alive&&setStatus(error.message));return()=>{alive=false}},[onGoogleUser,isNative]);
  const nativeLogin=async()=>{try{setStatus('Abrindo conta Google do Android...');onGoogleUser(await signInWithNativeGoogle())}catch(error){setStatus(`Falha no Google Android: ${error.message}`)}};
  const demo=()=>onGoogleUser({id:'google-demo-marina',name:'Marina Google',email:'marina.google@example.com',avatar:'M',picture:'',provider:'google-demo',bio:'Conta Google demo conectada ao Stream Review.'});
  return <div className="backdrop"><section className="modal auth-modal"><button className="x" onClick={close}>×</button><span>Conta Google</span><h2>Entrar no Stream Review</h2><p>Use sua conta Google para salvar biblioteca, importações e preferências. Na demo, o token não é armazenado; guardamos apenas nome, e-mail e foto no navegador.</p><div className="auth-hero"><FilmSlate size={28} weight="duotone"/><div><b>{isNative?'Login nativo Android':'Histórico protegido'}</b><small>{isNative?'Usando @capgo/capacitor-social-login com o Web Client ID.':'Google Identity Services no navegador.'}</small></div></div>{isNative&&GOOGLE_CLIENT_ID?<button className="google-demo" onClick={nativeLogin}><GoogleLogo size={20} weight="bold"/> Continuar com Google</button>:<div className="google-slot" ref={googleRef}/>} {!GOOGLE_CLIENT_ID&&<button className="google-demo" onClick={demo}><GoogleLogo size={20} weight="bold"/> Testar fluxo Google demo</button>}<p className="auth-note">{status}</p><div className="detailActions"><button className="ghost" onClick={close}>Agora não</button></div></section></div>
}
function Dialog({children,close}){return <div className="backdrop"><section className="modal wide"><button className="x" onClick={close}>×</button>{children}</section></div>}
function Card({t,open,watch,markMovie,rate,index=0}){return <article className="card motion-card" {...motionProps(index)}><button className="poster" onClick={()=>open(t.id)} aria-label={`Abrir detalhes de ${t.name}`}><SafeImage src={t.poster} title={t.name} type={t.type}/><span>{t.type==='movie'?(t.watched?'visto':'Filme'):`${progress(t)}%`}</span></button><div><button className="title" onClick={()=>open(t.id)}>{t.name}</button><small>{t.year} · {t.platform}</small><p>{t.genres.slice(0,2).join(' · ')}</p><footer><button onClick={()=>watch(t.id)}>{t.watchlist?'✓ Lista':'+ Lista'}</button>{t.type==='movie'&&<button onClick={()=>markMovie(t.id)}>{t.watched?'Visto':'Marcar'}</button>}</footer>{rate&&<div className="miniStars">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>rate(t.id,n)} className={t.rating>=n?'filled':''} aria-label={`Dar ${n} estrelas para ${t.name}`}>★</button>)}</div>}</div></article>}
function Block({title,sub,children}){return <section className="block"><header><h2>{title}</h2>{sub&&<p>{sub}</p>}</header>{children}</section>}
function Timeline({ups,open}){return <div className="timeline">{ups.map((u,i)=><button className="motion-card" key={u.id} onClick={()=>open(u.titleId)} {...motionProps(i)}><time><b>{u.day}</b><span>{u.month}</span></time><div><b>{u.title}</b><span>{u.text}</span></div><em>{u.kind}</em></button>)}</div>}
function Metrics({st}){return <div className="metrics"><p><b>{st.watched}</b><span>títulos</span></p><p><b>{st.eps}</b><span>episódios</span></p><p><b>{st.hours}h</b><span>assistidas</span></p></div>}
function findTitle(target,titles){return titles.find(t=>t.id===target||allEpisodes(t).some(e=>e.id===target))}
function typeLabel(t){return t==='movie'?'Filme':t==='anime'?'Anime':'Série'}

createRoot(document.getElementById('root')).render(<App/>);
