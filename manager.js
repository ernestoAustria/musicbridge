/* MusicBridge Playlist Manager 0.8 – read-only audit and local backups */
(()=>{
const el=id=>document.getElementById(id), state={playlists:[],items:[],selected:null,duplicates:[]};
const msg=s=>{el('managerStatus').textContent=s};
const btn=(id,disabled)=>{el(id).disabled=disabled};
const norm=s=>(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
async function fetchSpotify(path){
 if(!token)throw Error('Bitte zuerst Spotify verbinden.');
 const result=await api(path);
 return result;
}
async function allPages(path,max=500){
 let items=[],next=path;
 while(next){
  const data=await fetchSpotify(next);
  items.push(...(data.items||[]));
  if(items.length>max)throw Error('Sicherheitsgrenze von '+max+' Einträgen erreicht.');
  next=data.next?new URL(data.next).pathname.replace(/^\/v1/,'')+new URL(data.next).search:null;
 }
 return items;
}
const name=p=>p.name||'Ohne Namen';
function reset(){state.items=[];state.duplicates=[];el('managerResults').replaceChildren();btn('managerExport',true)}
async function loadPlaylists(){
 reset();msg('Lade Playlists …');
 state.playlists=(await allPages('/me/playlists?limit=50',500)).filter(p=>p&&p.id);
 const select=el('managerSelect');select.replaceChildren(new Option('Playlist auswählen',''));
 for(const p of state.playlists)select.add(new Option(name(p),p.id));
 msg(state.playlists.length+' Playlists geladen. Wähle eine für die Prüfung.');
}
async function audit(){
 const id=el('managerSelect').value;if(!id)throw Error('Bitte Playlist auswählen.');
 reset();state.selected=state.playlists.find(p=>p.id===id);
 msg('Lese Playlist-Titel …');
 const items=await allPages('/playlists/'+encodeURIComponent(id)+'/items?limit=50',10000);
 state.items=items.map((entry,i)=>{
  const t=entry.item||entry.track||{};
  return {position:i+1,id:t.id||null,uri:t.uri||null,title:t.name||'(nicht verfügbar)',artist:(t.artists||[]).map(a=>a.name).join(', '),album:t.album?.name||'',type:t.type||'',available:!!t.id};
 });
 const groups=new Map();
 for(const t of state.items){if(!t.id)continue;const k=t.id;groups.set(k,[...(groups.get(k)||[]),t]);}
 state.duplicates=[...groups.values()].filter(a=>a.length>1);
 const root=el('managerResults');root.replaceChildren();
 const summary=document.createElement('p');summary.textContent=state.items.length+' Einträge · '+state.duplicates.reduce((n,a)=>n+a.length-1,0)+' zusätzliche Duplikate (identische Spotify-ID)';root.append(summary);
 for(const group of state.duplicates.slice(0,100)){
  const p=document.createElement('p');p.textContent=group[0].title+' — '+group[0].artist+' (Positionen: '+group.map(x=>x.position).join(', ')+')';root.append(p);
 }
 if(!state.duplicates.length){const p=document.createElement('p');p.textContent='Keine identischen Spotify-Titel-IDs doppelt vorhanden.';root.append(p)}
 btn('managerExport',false);msg('Analyse abgeschlossen. Es wurden keine Spotify-Daten verändert.');
}
function download(){
 if(!state.selected||!state.items.length)throw Error('Bitte zuerst eine Playlist analysieren.');
 const safe=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
 const csv='Position;Titel;Künstler;Album;Spotify URI\r\n'+state.items.map(t=>[t.position,t.title,t.artist,t.album,t.uri||''].map(safe).join(';')).join('\r\n');
 const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='musicbridge-'+(name(state.selected).replace(/[^a-z0-9äöü_-]/gi,'_').slice(0,45)||'playlist')+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
 msg('CSV-Backup lokal heruntergeladen. Keine Daten an andere Dienste übertragen.');
}
async function run(fn){for(const id of ['managerLoad','managerAudit','managerExport'])btn(id,true);try{await fn()}catch(e){msg(e.message)}finally{btn('managerLoad',!token);btn('managerAudit',!token||!el('managerSelect').value);btn('managerExport',!state.items.length)}}
el('managerLoad').onclick=()=>run(loadPlaylists);
el('managerAudit').onclick=()=>run(audit);
el('managerExport').onclick=()=>run(download);
el('managerSelect').onchange=()=>{reset();btn('managerAudit',!token||!el('managerSelect').value)};
const originalControls=controls;controls=function(){originalControls();btn('managerLoad',!token);btn('managerAudit',!token||!el('managerSelect').value)};
controls();
})();