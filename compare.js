/* MusicBridge 0.9 – compare and merge own playlists; originals never modified. */
(()=>{
const $=id=>document.getElementById(id);
const state={playlists:[],a:null,b:null,merged:[]};
const say=s=>$('compareStatus').textContent=s;
const uri=t=>t?.uri||'';
const key=t=>uri(t);
const safeText=(node,s)=>node.textContent=s;
async function pages(path,max=10000){
 let next=path,out=[];
 while(next){
  const j=await api(next);
  out.push(...(j.items||[]));
  if(out.length>max)throw Error('Maximal '+max+' Einträge pro Playlist unterstützt.');
  if(!j.next)break;
  const u=new URL(j.next);next=u.pathname.replace(/^\/v1/,'')+u.search;
 }
 return out;
}
async function load(){
 if(!token)throw Error('Bitte Spotify verbinden.');
 say('Lade Playlists …');
 state.playlists=(await pages('/me/playlists?limit=50',500)).filter(x=>x?.id);
 for(const id of ['compareA','compareB']){
  const s=$(id);s.replaceChildren(new Option('Playlist wählen',''));
  state.playlists.forEach(p=>s.add(new Option(p.name,p.id)));
 }
 say(state.playlists.length+' Playlists geladen.');
}
async function get(id){
 const p=state.playlists.find(x=>x.id===id);
 if(!p)throw Error('Playlist nicht gefunden.');
 const entries=await pages('/playlists/'+encodeURIComponent(id)+'/items?limit=50');
 return {p,tracks:entries.map(e=>e.item||e.track).filter(t=>t?.uri&&t.type==='track')};
}
function preview(a,b){
 const aKeys=new Set(a.tracks.map(key)),bKeys=new Set(b.tracks.map(key));
 const onlyA=a.tracks.filter(t=>!bKeys.has(key(t))),onlyB=b.tracks.filter(t=>!aKeys.has(key(t))),both=a.tracks.filter(t=>bKeys.has(key(t)));
 const root=$('compareResults');root.replaceChildren();
 const h=document.createElement('p');h.textContent='Nur A: '+onlyA.length+' · Nur B: '+onlyB.length+' · In beiden: '+both.length;root.append(h);
 for(const [label,items] of [['Nur in A',onlyA],['Nur in B',onlyB],['In beiden',both]]){
  const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=label+' ('+items.length+')';details.append(summary);
  for(const t of items.slice(0,150)){const p=document.createElement('p');p.textContent=t.name+' — '+(t.artists||[]).map(a=>a.name).join(', ');details.append(p)}
  if(items.length>150){const p=document.createElement('p');p.textContent='Weitere '+(items.length-150)+' Einträge nicht angezeigt.';details.append(p)}
  root.append(details);
 }
}
async function compare(){
 const a=$('compareA').value,b=$('compareB').value;
 if(!a||!b||a===b)throw Error('Bitte zwei unterschiedliche Playlists auswählen.');
 say('Lese Playlist A …');state.a=await get(a);
 say('Lese Playlist B …');state.b=await get(b);
 preview(state.a,state.b);buildMerge();
 say('Vergleich fertig. Original-Playlists unverändert.');
}
function buildMerge(){
 const keepDuplicates=$('compareDuplicates').checked;
 const all=[...state.a.tracks,...state.b.tracks];
 const seen=new Set();
 state.merged=all.filter(t=>{if(!t.uri.startsWith('spotify:track:'))return false;if(keepDuplicates)return true;if(seen.has(t.uri))return false;seen.add(t.uri);return true;});
 $('compareCount').textContent=state.merged.length+' Titel für neue Playlist vorbereitet.';
 $('compareCreate').disabled=!state.merged.length;
}
async function create(){
 if(!state.a||!state.b)throw Error('Bitte zuerst vergleichen.');
 buildMerge();
 const name=$('compareName').value.trim();
 if(!name)throw Error('Bitte Namen für die neue Playlist eingeben.');
 if(!confirm('Neue PRIVATE Spotify-Playlist „'+name+'“ mit '+state.merged.length+' Songs erstellen? Beide Originale bleiben unverändert.'))return;
 let created=null,done=0;
 try{
  created=await api('/me/playlists','POST',{name,public:false,description:'Zusammengeführt mit MusicBridge'});
  for(let i=0;i<state.merged.length;i+=100){
   await api('/playlists/'+encodeURIComponent(created.id)+'/items','POST',{uris:state.merged.slice(i,i+100).map(t=>t.uri)});
   done=Math.min(i+100,state.merged.length);say(done+' / '+state.merged.length+' Titel übertragen …');
  }
  say('Neue Playlist erstellt: '+done+' Songs. Originale unverändert.');
  const a=$('compareCreated');a.href='https://open.spotify.com/playlist/'+encodeURIComponent(created.id);a.hidden=false;
 }catch(e){
  if(created)throw Error('Neue Playlist existiert bereits ('+created.id+'), '+done+' Songs bestätigt. Bitte in Spotify prüfen; nicht erneut erstellen. '+e.message);
  throw e;
 }
}
async function run(fn){for(const id of ['compareLoad','compareRun','compareCreate'])$(id).disabled=true;try{await fn()}catch(e){say(e.message)}finally{$('compareLoad').disabled=!token;$('compareRun').disabled=!token;$('compareCreate').disabled=!token||!state.merged.length}}
$('compareLoad').onclick=()=>run(load);
$('compareRun').onclick=()=>run(compare);
$('compareCreate').onclick=()=>run(create);
$('compareDuplicates').onchange=()=>{if(state.a&&state.b)buildMerge()};
for(const id of ['compareA','compareB'])$(id).onchange=()=>{state.a=null;state.b=null;state.merged=[];$('compareCreate').disabled=true;$('compareResults').replaceChildren();$('compareCount').textContent=''};
const original=controls;controls=function(){original();$('compareLoad').disabled=!token};
controls();
})();