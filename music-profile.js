/* Private, on-device Spotify music profile. No data uploaded to GitHub. */
(()=>{
'use strict';
const el=id=>document.getElementById(id);
const out=el('profileResults'),msg=el('profileStatus');
const scope=['user-read-recently-played','user-top-read','user-library-read'];
const say=s=>msg.textContent=s;
function section(title,subtitle){const box=document.createElement('section');box.style.margin='18px 0';const h=document.createElement('h3');h.textContent=title;box.append(h);if(subtitle){const p=document.createElement('p');p.className='muted';p.textContent=subtitle;box.append(p)}out.append(box);return box}
function bars(box,entries){if(!entries.length){box.append(document.createTextNode('Keine Daten verfügbar.'));return}const max=entries[0][1]||1;for(const [name,n] of entries.slice(0,10)){const line=document.createElement('div');line.style.margin='9px 0';const label=document.createElement('div');label.textContent=name+' · '+n;const track=document.createElement('div');track.style.cssText='height:9px;background:#2b3852;border-radius:8px;overflow:hidden';const bar=document.createElement('div');bar.style.cssText='height:100%;background:#9bf5b1;width:'+Math.max(2,100*n/max)+'%';track.append(bar);line.append(label,track);box.append(line)}}
const rank=map=>[...map.entries()].sort((a,b)=>b[1]-a[1]);
const add=(map,key,n=1)=>{if(key)map.set(key,(map.get(key)||0)+n)};
async function page(path,maxPages=5){let all=[],next=path;for(let i=0;i<maxPages&&next;i++){const data=await api(next);all.push(...(data.items||[]));next=data.next?new URL(data.next).pathname.replace(/^\/v1/,'')+new URL(data.next).search:null;}return all}
async function analyze(){
 out.replaceChildren();
 if(!token){say('Bitte zuerst Spotify verbinden.');return}
 const granted=(token.scope||'').split(' ');
 if(scope.some(s=>!granted.includes(s))){say('Fehlende Musikprofil-Rechte: '+scope.filter(s=>!granted.includes(s)).join(', ')+'. Bitte „Spotify-Zugriff fürs Musikprofil“ wählen. Falls Spotify diese Rechte nicht freigibt, ist das durch die Spotify-App-Berechtigungen begrenzt.');return}
 el('profileAnalyze').disabled=true;
 try{
  const tasks=[
   ['Kürzlich gehört',()=>page('/me/player/recently-played?limit=50',1)],
   ['Meistgehörte Titel (Spotify)',()=>api('/me/top/tracks?time_range=medium_term&limit=50')],
   ['Top-Künstler (Spotify)',()=>api('/me/top/artists?time_range=medium_term&limit=50')],
   ['Gespeicherte Songs',()=>page('/me/tracks?limit=50',4)],
   ['Playlists',()=>page('/me/playlists?limit=50',2)]
  ];
  const data={};const errors=[];
  for(const [label,fn] of tasks){say('Analysiere: '+label+' …');try{data[label]=await fn()}catch(e){errors.push(label+': '+e.message)}}
  const recent=data['Kürzlich gehört']||[];
  const topTracks=data['Meistgehörte Titel (Spotify)']?.items||[];
  const topArtists=data['Top-Künstler (Spotify)']?.items||[];
  const saved=data['Gespeicherte Songs']||[];
  const playlists=data.Playlists||[];
  const topArtistMap=new Map(),genreMap=new Map(),recentMap=new Map(),savedMap=new Map();
  for(const a of topArtists){add(topArtistMap,a.name);for(const g of a.genres||[])add(genreMap,g)}
  for(const x of recent){const t=x.track;if(t)add(recentMap,t.name+' — '+(t.artists||[]).map(a=>a.name).join(', '))}
  for(const x of saved){const t=x.track;if(t)for(const a of t.artists||[])add(savedMap,a.name)}
  const overview=section('Deine Musik auf einen Blick','Momentaufnahme der abrufbaren Spotify-Daten');
  const summary=document.createElement('p');summary.textContent=playlists.length+' geladene Playlists · '+saved.length+' geladene gespeicherte Songs · '+recent.length+' zuletzt gespielte Einträge';overview.append(summary);
  const tops=section('Deine Top-Songs','Spotify-Rangfolge für ungefähr die letzten sechs Monate; keine exakten Abspielzahlen');
  topTracks.slice(0,10).forEach((t,i)=>{const p=document.createElement('p');p.textContent=(i+1)+'. '+t.name+' — '+(t.artists||[]).map(a=>a.name).join(', ');tops.append(p)});
  if(!topTracks.length)tops.append('Keine Top-Songs verfügbar.');
  bars(section('Top-Künstler','Rangfolge aus Spotify, keine exakten Hörzahlen'),topArtists.slice(0,10).map((a,i)=>[a.name,10-i]));
  bars(section('Genres deiner Top-Künstler','Genre-Tags, soweit von Spotify geliefert; keine prozentuale Hörzeit'),rank(genreMap));
  bars(section('Kürzlich gespielte Songs','Häufigkeit nur innerhalb der maximal 50 jüngsten API-Einträge'),rank(recentMap));
  bars(section('Künstler in gespeicherten Songs','Häufigkeit in den bis zu 200 abgefragten gespeicherten Songs'),rank(savedMap));
  const playlistBox=section('Playlist-Übersicht','Bis zu 100 geladene Playlists, nicht deine vollständige Sammlung, falls du mehr besitzt');
  playlists.slice(0,12).forEach(p=>{if(!p)return;const line=document.createElement('p');line.textContent=p.name+' · '+(p.items?.total??p.tracks?.total??'?')+' Titel';playlistBox.append(line)});
  if(errors.length){const e=section('Eingeschränkte Daten','Einige Spotify-Endpunkte sind möglicherweise für dein Entwicklerkonto nicht freigegeben.');for(const x of errors){const p=document.createElement('p');p.textContent=x;e.append(p)}}
  say('Musikprofil geladen. Die Daten bleiben in diesem Browser-Tab und werden nicht an GitHub übertragen.');
 }catch(e){say('Analyse fehlgeschlagen: '+e.message)}finally{el('profileAnalyze').disabled=false}
}
el('profileAnalyze').onclick=analyze;
el('profileAuthorize').onclick=()=>login('profile');
})();