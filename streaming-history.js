/* Spotify export analysis, all parsing and aggregation remain on device. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const files=$('historyFiles'),status=$('historyStatus'),root=$('historyDashboard');
let events=[];
const fmt=n=>new Intl.NumberFormat('de-AT').format(n);
const hours=n=>(n/3600000).toLocaleString('de-AT',{maximumFractionDigits:1});
const rank=m=>[...m].sort((a,b)=>b[1]-a[1]);
function mapCount(m,k,n=1){if(k)m.set(k,(m.get(k)||0)+n)}
function parseRow(r){
 if(!r||typeof r!=='object')return null;
 const ms=Number(r.ms_played??r.msPlayed??0);
 const when=r.ts??r.endTime;
 const date=when?new Date(when):null;
 if(!date||!Number.isFinite(date.getTime())||!Number.isFinite(ms)||ms<0)return null;
 const title=r.master_metadata_track_name??r.trackName??r.track_name??'';
 const artist=r.master_metadata_album_artist_name??r.artistName??r.artist_name??'';
 if(!title&&!artist)return null;
 return {date,ms,title:String(title),artist:String(artist),skipped:!!r.skipped};
}
function panel(title,detail){const p=document.createElement('div');p.className='history-chart';const h=document.createElement('h3');h.textContent=title;p.append(h);if(detail){const s=document.createElement('p');s.className='muted';s.textContent=detail;p.append(s)}root.append(p);return p}
function chart(parent,entries,format=n=>fmt(n),limit=12){
 const arr=entries.slice(0,limit),max=Math.max(1,...arr.map(x=>x[1]));
 if(!arr.length){parent.append(document.createTextNode('Keine Daten vorhanden.'));return}
 for(const [label,val] of arr){
  const row=document.createElement('div');row.className='history-bar-row';
  const top=document.createElement('div');top.className='history-bar-label';
  const name=document.createElement('span');name.textContent=label;name.title=label;
  const value=document.createElement('strong');value.textContent=format(val);
  top.append(name,value);
  const track=document.createElement('div');track.className='history-bar-track';
  const fill=document.createElement('div');fill.className='history-bar-fill';fill.style.width=(val/max*100)+'%';track.append(fill);
  row.append(top,track);parent.append(row);
 }
}
function stat(parent,name,value){const d=document.createElement('div');d.className='history-stat';const big=document.createElement('strong');big.textContent=value;const small=document.createElement('span');small.textContent=name;d.append(big,small);parent.append(d)}
function render(){
 root.replaceChildren();
 if(!events.length)return;
 const years=new Map(),months=new Map(),artists=new Map(),songs=new Map(),hoursDay=new Map(),weekdays=new Map();
 let total=0;const uniqueArtists=new Set(),uniqueSongs=new Set();
 for(const e of events){
  total+=e.ms;
  const yr=e.date.getUTCFullYear().toString(),mo=yr+'-'+String(e.date.getUTCMonth()+1).padStart(2,'0');
  mapCount(years,yr,e.ms);mapCount(months,mo,e.ms);mapCount(artists,e.artist,e.ms);mapCount(songs,e.title+' — '+e.artist,e.ms);
  uniqueArtists.add(e.artist);uniqueSongs.add(e.title+'|'+e.artist);
  mapCount(hoursDay,String(e.date.getHours()).padStart(2,'0')+':00',e.ms);
  mapCount(weekdays,['So','Mo','Di','Mi','Do','Fr','Sa'][e.date.getDay()],e.ms);
 }
 const stats=document.createElement('div');stats.className='history-stats';root.append(stats);
 stat(stats,'Wiedergaben',fmt(events.length));stat(stats,'Hörstunden',hours(total));stat(stats,'Künstler',fmt(uniqueArtists.size));stat(stats,'Songs',fmt(uniqueSongs.size));
 const controls=document.createElement('div');controls.className='history-controls';
 const label=document.createElement('label');label.textContent='Zeitraum: ';
 const select=document.createElement('select');select.style.maxWidth='180px';select.add(new Option('Alle Jahre','all'));
 for(const y of [...years.keys()].sort((a,b)=>b.localeCompare(a)))select.add(new Option(y,y));
 label.append(select);controls.append(label);root.append(controls);
 const dynamic=document.createElement('div');dynamic.className='history-grid';root.append(dynamic);
 function redraw(){
  dynamic.replaceChildren();
  const filtered=select.value==='all'?events:events.filter(e=>String(e.date.getUTCFullYear())===select.value);
  const yr=new Map(),mo=new Map(),art=new Map(),song=new Map(),hr=new Map(),day=new Map();
  for(const e of filtered){const y=e.date.getUTCFullYear().toString();mapCount(yr,y,e.ms);mapCount(mo,y+'-'+String(e.date.getUTCMonth()+1).padStart(2,'0'),e.ms);mapCount(art,e.artist,e.ms);mapCount(song,e.title+' — '+e.artist,e.ms);mapCount(hr,String(e.date.getHours()).padStart(2,'0')+':00',e.ms);mapCount(day,['So','Mo','Di','Mi','Do','Fr','Sa'][e.date.getDay()],e.ms)}
  const make=(title,detail,items,formatter,limit)=>{const c=document.createElement('div');c.className='history-chart';const h=document.createElement('h3');h.textContent=title;c.append(h);const p=document.createElement('p');p.className='muted';p.textContent=detail;c.append(p);chart(c,items,formatter,limit);dynamic.append(c)};
  make('Top-Künstler','Hörstunden',rank(art),hours,12);
  make('Top-Songs','Hörstunden',rank(song),hours,12);
  make('Entwicklung pro Monat','Hörstunden',rank(mo).sort((a,b)=>a[0].localeCompare(b[0])).slice(-18),hours,18);
  make('Hörgewohnheiten nach Uhrzeit','Lokale Browser-Zeitzone; Hörstunden',rank(hr).sort((a,b)=>a[0].localeCompare(b[0])),hours,24);
  make('Wochentage','Hörstunden', ['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>[d,day.get(d)||0]),hours,7);
  if(select.value==='all')make('Jahresvergleich','Hörstunden',rank(yr).sort((a,b)=>a[0].localeCompare(b[0])),hours,30);
 }
 select.onchange=redraw;redraw();
}
$('historyImport').onclick=async()=>{
 const selected=[...files.files||[]];
 if(!selected.length){status.textContent='Bitte Spotify-JSON-Dateien auswählen.';return}
 const imported=[];let bad=0,unknown=0;
 $('historyImport').disabled=true;
 try{
  for(const f of selected){
   if(!f.name.toLowerCase().endsWith('.json')){bad++;continue}
   try{
    const parsed=JSON.parse(await f.text());
    const rows=Array.isArray(parsed)?parsed:Array.isArray(parsed?.items)?parsed.items:null;
    if(!rows){unknown++;continue}
    const clean=rows.map(parseRow).filter(Boolean);
    if(!clean.length){unknown++;continue}
    imported.push(...clean);
   }catch{bad++}
  }
  if(!imported.length){status.textContent='Keine gültigen Spotify-Streaming-Daten gefunden. Bitte entpackte JSON-Dateien aus dem Spotify-Datenexport auswählen.';return}
  const unique=new Map();
  for(const e of imported){const k=e.date.toISOString()+'|'+e.title+'|'+e.artist+'|'+e.ms;unique.set(k,e)}
  events=[...unique.values()].sort((a,b)=>a.date-b.date);
  render();
  status.textContent=fmt(events.length)+' Wiedergaben aus '+selected.length+' Datei(en) lokal ausgewertet.'+(bad||unknown?' '+(bad+unknown)+' Datei(en) übersprungen.':'')+' Es wurde nichts hochgeladen.';
 }catch(e){status.textContent='Importfehler: '+e.message}finally{$('historyImport').disabled=false}
};
$('historyClear').onclick=()=>{events=[];files.value='';root.replaceChildren();status.textContent='Importdaten aus dieser Ansicht gelöscht.'};
})();