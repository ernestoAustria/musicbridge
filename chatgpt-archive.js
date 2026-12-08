/* MusicBridge ChatGPT archive – public read-only GitHub Pages feed. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const feed='./chatgpt-playlists.json';
const message=$('gptArchiveStatus'),list=$('gptArchiveList');
const say=s=>{message.textContent=s};
const csvCell=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
async function refresh(){
 say('Lade die letzten fünf Playlists …');list.replaceChildren();
 try{
  const r=await fetch(feed+'?t='+Date.now(),{cache:'no-store'});
  if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();
  if(!Array.isArray(j.playlists))throw Error('Ungültiges Archivformat');
  const entries=j.playlists.slice(0,5);
  if(!entries.length){say('Noch keine ChatGPT-Playlists gespeichert.');return;}
  for(const p of entries){
   if(!p||!Array.isArray(p.tracks))continue;
   const item=document.createElement('div');item.className='service';item.style.alignItems='flex-start';
   const info=document.createElement('div');info.style.flex='1';
   const title=document.createElement('strong');title.textContent=String(p.name||'Ohne Titel');
   const note=document.createElement('small');note.textContent=String(p.hint||p.description||'')+' · '+p.tracks.length+' Titel'+(p.createdAt?' · '+new Date(p.createdAt).toLocaleDateString('de-AT'):'');
   info.append(title,note);
   const button=document.createElement('button');button.textContent='Laden';
   button.onclick=()=>{
    if(!p.tracks.length){say('Diese Playlist enthält keine Titel.');return;}
    const csv='Titel;Künstler\n'+p.tracks.filter(t=>t&&t.title&&t.artist).map(t=>csvCell(t.title)+';'+csvCell(t.artist)).join('\n');
    if(csv==='Titel;Künstler\n'){say('Keine gültigen Titel vorhanden.');return;}
    if($('csv').value.trim()!=='Titel;Künstler'&&!confirm('Aktuelle Eingabe durch „'+p.name+'“ ersetzen?'))return;
    $('csv').value=csv;$('name').value=String(p.name||'ChatGPT Playlist').slice(0,100);
    if($('description'))$('description').value=String(p.description||'').slice(0,300);
    if($('visibility'))$('visibility').value='private';
    $('load').click();
    say('„'+p.name+'“ übernommen. Jetzt Spotify-Abgleich starten und Treffer kontrollieren.');
    $('csv').scrollIntoView({behavior:'smooth',block:'center'});
   };
   item.append(info,button);list.append(item);
  }
  say('Bis zu fünf zuletzt gespeicherte Playlists. Neue Listen werden nach Aktualisierung angezeigt.');
 }catch(e){say('Archiv konnte nicht geladen werden: '+e.message);}
}
$('gptArchiveRefresh').addEventListener('click',refresh);refresh();
})();