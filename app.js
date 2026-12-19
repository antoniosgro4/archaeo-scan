const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CLS={A:"Già nota o associata a un bene noto",B:"Probabilmente moderna",C:"Probabilmente naturale",D:"Possibile struttura antica da verificare",E:"Indeterminata"},COL={A:"#19678f",B:"#66706c",C:"#4c7d3c",D:"#a3341f",E:"#9a6a12"};
const KN={siti_archeologici:["Siti archeologici","#19678f"],vincoli_archeologici:["Vincoli archeologici","#7b2d8b"],aree_interesse_arch:["Aree di interesse archeologico","#b0579f"],viabilita_storica:["Regie trazzere","#8f4f1f"]};
const SITR="https://map.sitr.regione.sicilia.it/gis/rest/services/",WEB={orto2019:["Ortofoto 2019","ortofoto/ortofoto_2019_20cm_sicilia/ImageServer"],orto2000:["Ortofoto 2000","ortofoto/Ortofoto_IT2000/ImageServer"],igm:["Carta IGM 1:25.000","igm/Mosaico_IGM_25000/ImageServer"]};
const LOC={rilievo:"Rilievo ombreggiato",microrilievo:"Microrilievo (rosso in rilievo, blu incavato)"},NAME={...LOC,...Object.fromEntries(Object.entries(WEB).map(([k,v])=>[k,v[0]+" (serve rete)"]))};
const SHORT={rilievo:"LiDAR",microrilievo:"Microrilievo",orto2019:"Foto 2019",orto2000:"Foto 2000",igm:"IGM"};
const store={get(k,d){try{return JSON.parse(localStorage.getItem("as:"+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("as:"+k,JSON.stringify(v));return true}catch{return false}}};
const U=store.get("ui",{left:"orto2019",right:"rilievo",split:.5,min:55,cls:["A","B","C","D","E"],sort:"priority",rev:false,com:"",known:["siti_archeologici"]});let notes=store.get("note",{}),D,P,sel=null,me=null,tab="map",mt;
const num=(v,n=0)=>v==null?"n.d.":v.toFixed(n).replace(".",","),say=(t,ms=4000)=>{const m=$("#msg");m.textContent=t;m.hidden=!t;clearTimeout(mt);if(t&&ms)mt=setTimeout(()=>m.hidden=true,ms)},save=()=>store.set("ui",U);

const map=L.map("map",{zoomControl:false,preferCanvas:true,maxZoom:20,minZoom:10}).setView([38.12,15.29],12);L.control.scale({imperial:false}).addTo(map);map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>').addAttribution("LiDAR: MASE, CC BY 4.0; carte e beni noti: Regione Siciliana SITR, CC BY 4.0");
for(const[n,z]of[["base",201],["over",202],["known",410],["anom",420],["me",430]])map.createPane(n).style.zIndex=z;
const bufs=new Map();      // pacchetti gia' letti: pochi alla volta, la memoria del telefono e' limitata
function pack(p){if(bufs.has(p)){const b=bufs.get(p);bufs.delete(p);bufs.set(p,b);return b}const q=fetch(P[p].f).then(r=>{if(!r.ok)throw Error(r.status);return r.blob()});q.catch(()=>bufs.delete(p));bufs.set(p,q);if(bufs.size>24)bufs.delete(bufs.keys().next().value);return q}
async function tileBlob(k,z,x,y){const d=z-14,p=d<0?k+"-base":`${k}-${x>>d}-${y>>d}`,t=P[p]?.t[`${z}/${x}/${y}`];return t?(await pack(p)).slice(t[0],t[0]+t[1],"image/webp"):null}
const Rel=L.GridLayer.extend({createTile(c,done){const i=document.createElement("img");i.alt="";tileBlob(this.options.k,c.z,c.x,c.y).then(b=>{if(!b)return done(null,i);const u=URL.createObjectURL(b);i.onload=i.onerror=()=>{URL.revokeObjectURL(u);done(null,i)};i.src=u}).catch(e=>done(e,i));return i}});
const url=(k,b,n)=>SITR+WEB[k][1]+`/exportImage?bbox=${b.join(",")}&bboxSR=3857&imageSR=3857&size=${n},${n}&format=jpg&f=image`;
const Web=L.TileLayer.extend({getTileUrl(c){const h=20037508.342789244,s=2*h/2**c.z;return url(this.options.k,[c.x*s-h,h-(c.y+1)*s,(c.x+1)*s-h,h-c.y*s],256)}});
const mk=(k,pane,opacity)=>LOC[k]?new Rel({k,pane,opacity,minNativeZoom:11,maxNativeZoom:17,maxZoom:20}):new Web("",{k,pane,opacity,maxZoom:20});
let on=[];function layers(){on.forEach(l=>l.remove());on=[[U.left,"base"],[U.right,"over"]].flatMap(([k,p])=>[...(WEB[k]?[mk("rilievo",p,1)]:[]),mk(k,p,1).setZIndex(2)]).map(l=>l.addTo(map));      // sotto le foto c'e' il rilievo: senza rete si vede quello
  $("#ll").textContent=SHORT[U.left];$("#lr").textContent=SHORT[U.right];clip();save()}
function clip(){const s=map.getSize(),x=s.x*U.split,q=a=>map.containerPointToLayerPoint(a),nw=q([0,0]),se=q([s.x,s.y]),m=q([x,0]).x;
  map.getPane("base").style.clip=`rect(${nw.y}px,${m}px,${se.y}px,${nw.x}px)`;map.getPane("over").style.clip=`rect(${nw.y}px,${se.x}px,${se.y}px,${m}px)`;const c=$("#cur");c.style.left=x+"px";c.setAttribute("aria-valuenow",Math.round(U.split*100));$("#ll").hidden=x<110;$("#lr").hidden=s.x-x<110}
map.on("move zoomend resize viewreset",clip);const slide=v=>{U.split=Math.min(.97,Math.max(.03,v));clip()};
$("#cur i").onpointerdown=e=>{const h=e.currentTarget;h.setPointerCapture(e.pointerId);h.onpointermove=v=>slide(v.clientX/map.getSize().x);h.onpointerup=h.onpointercancel=()=>{h.onpointermove=null;save()};e.preventDefault()};
$("#cur").onkeydown=e=>{const d={ArrowLeft:-.04,ArrowRight:.04}[e.key];if(d){slide(U.split+d);save()}};

const ren=L.canvas({pane:"anom",tolerance:14}),pts=L.layerGroup().addTo(map),shp=L.layerGroup().addTo(map),kl=L.layerGroup().addTo(map),pos=L.layerGroup().addTo(map);let vis=[];
const cls=a=>notes[a.id]?.cls||a.cls,label=a=>a.type[0].toUpperCase()+a.type.slice(1)+(a.sub?", "+a.sub:"");
function filter(){vis=D.items.filter(a=>a.id==sel||(a.priority>=U.min&&U.cls.includes(cls(a))&&(!U.com||a.comune==U.com)&&(!U.rev||a.review||notes[a.id])));const k=U.sort=="near"&&me?a=>map.distance(me,[a.lat,a.lon]):a=>-a.priority;vis=vis.map(a=>[k(a),a]).sort((p,q)=>p[0]-q[0]).map(p=>p[1])}
function draw(){filter();pts.clearLayers();for(const a of vis)L.circleMarker([a.lat,a.lon],{renderer:ren,pane:"anom",radius:a.id==sel?10:6,color:"#fff",weight:1.5,fillColor:COL[cls(a)],fillOpacity:1}).on("click",()=>pick(a.id)).addTo(pts);shapes()}
function shapes(){shp.clearLayers();if(map.getZoom()<15)return;const b=map.getBounds().pad(.2);for(const a of vis)if(b.contains([a.lat,a.lon]))L.geoJSON(a.g,{pane:"anom",renderer:ren,interactive:false,style:{color:a.id==sel?"#ffd600":COL[cls(a)],weight:a.id==sel?4:2,fill:false}}).addTo(shp)}
function known(){kl.clearLayers();for(const q of D.known)if(U.known.includes(q.k)){const c=KN[q.k][1];L.geoJSON(q.g,{pane:"known",style:{color:c,weight:3,fillOpacity:.08},pointToLayer:(f,l)=>L.circleMarker(l,{pane:"known",radius:8,color:c,weight:3,fillColor:"#fff",fillOpacity:.6})}).bindPopup(esc(q.n)).addTo(kl)}save()}
map.on("moveend",()=>D&&shapes());

function sheet(title,html,full){$("#st").textContent=title;$("#body").innerHTML=html;$("#body").scrollTop=0;$("#sheet").hidden=false;$("#sheet").classList.toggle("full",!!full)}
function close(){$("#sheet").hidden=true;if(sel){sel=null;draw()}go("map")}
function go(p){tab=p;document.querySelectorAll("nav button").forEach(b=>b.dataset.p==p?b.setAttribute("aria-current",true):b.removeAttribute("aria-current"));if(p=="map"){if(!sel)$("#sheet").hidden=true}else({list,layers:panel,info})[p]()}
$("#x").onclick=close;document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{if(b.dataset.p=="map")close();else if(D){if(sel){sel=null;draw()}go(b.dataset.p)}});

const zona=(id,all)=>`<select id="${id}"><option value="">${all}</option>${(D.comuni||[]).map(c=>`<option ${c.n==U.com?"selected":""}>${esc(c.n)}</option>`).join("")}</select>`;
function list(){sheet("Elenco",`<label>Comune ${zona("co","tutti")}</label><label>Ordina <select id="so"><option value="priority">per priorità di verifica</option><option value="near">dalle più vicine a me</option></select></label>
  <label>Priorità minima <b id="mv">${U.min}</b><input type="range" id="mi" min="0" max="85" value="${U.min}"></label>
  <div class="tog" role="group" aria-label="Classi da mostrare">${Object.keys(CLS).map(c=>`<button data-c="${c}" aria-label="${CLS[c]}" aria-pressed="${U.cls.includes(c)}"><span class="cls ${c}">${c}</span></button>`).join("")}</div>
  <label class="ck"><input type="checkbox" id="re" ${U.rev?"checked":""}> Solo già revisionate a vista</label><p id="n"></p><ol id="items"></ol>`,true);
  $("#so").value=U.sort;const up=()=>{save();draw();$("#n").textContent=vis.length?`${vis.length} anomalie su ${D.items.length}${vis.length>150?", qui le prime 150":""}`:"Nessuna anomalia con questi filtri. Abbassa la priorità minima o riattiva una classe.";
    $("#items").innerHTML=vis.slice(0,150).map(a=>`<li><button data-id="${a.id}"><span class="num">${Math.round(a.priority)}</span><span>${esc(label(a))}<small>${esc(a.toponym)}${a.comune&&!U.com?" ("+esc(a.comune)+")":""}, ${num(a.length)} × ${num(a.width)} m${me?", a "+dist(a):""}${notes[a.id]?", con nota":""}</small></span><span class="cls ${cls(a)}">${cls(a)}</span></button></li>`).join("")};
  $("#co").onchange=e=>{U.com=e.target.value;const c=D.comuni.find(q=>q.n==U.com);map.fitBounds(L.geoJSON(c?c.g:D.area).getBounds(),{animate:false});up()};$("#so").onchange=e=>{U.sort=e.target.value;if(U.sort=="near"&&!me){gps(true);say("Attendo la posizione, poi riordino l'elenco")}up()};$("#mi").oninput=e=>{U.min=+e.target.value;$("#mv").textContent=U.min};$("#mi").onchange=up;$("#re").onchange=e=>{U.rev=e.target.checked;up()};
  document.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{const c=b.dataset.c,on=U.cls.includes(c);U.cls=on?U.cls.filter(x=>x!=c):[...U.cls,c];b.setAttribute("aria-pressed",!on);up()});$("#items").onclick=e=>{const b=e.target.closest("[data-id]");if(b)pick(b.dataset.id)};up()}
const dist=a=>{const d=map.distance(me,[a.lat,a.lon]);return d<950?Math.round(d/10)*10+" m":num(d/1000,1)+" km"};

function panel(){const o=k=>Object.entries(NAME).map(([i,n])=>`<option value="${i}" ${i==k?"selected":""}>${n}</option>`).join("");
  sheet("Strati",`<p>Trascina la barra gialla sulla mappa per scoprire il terreno sotto foto e vegetazione.</p><label>A sinistra della barra <select id="lb">${o(U.left)}</select></label><label>A destra della barra <select id="lo">${o(U.right)}</select></label><h2>Dati già noti</h2>${Object.entries(KN).map(([k,v])=>`<label class="ck"><input type="checkbox" data-k="${k}" ${U.known.includes(k)?"checked":""}><span style="color:${v[1]}">●</span>${v[0]}</label>`).join("")}`);
  $("#lb").onchange=e=>{U.left=e.target.value;layers()};$("#lo").onchange=e=>{U.right=e.target.value;layers()};
  document.querySelectorAll("[data-k]").forEach(c=>c.onchange=()=>{U.known=c.checked?[...U.known,c.dataset.k]:U.known.filter(k=>k!=c.dataset.k);known()})}

function pick(id){const a=D.items.find(q=>q.id==id);if(!a)return;sel=id;tab="card";go2map();draw();const n=notes[id],li=(t,x)=>x?.length?`<h2>${t}</h2><ul>${x.map(q=>`<li>${esc(q)}</li>`).join("")}</ul>`:"";
  sheet(label(a),`<div class="verdict"><p class="row"><span class="cls ${cls(a)}">${cls(a)}</span><strong>${CLS[cls(a)]}</strong></p><p>${a.review?esc(a.review):"Classificata dal programma, mai guardata da nessuno."}</p></div>
  <div class="row" style="margin-top:12px"><a class="btn pri" href="https://maps.apple.com/?daddr=${a.lat},${a.lon}" target="_blank" rel="noopener">Indicazioni stradali</a><button id="cp">Copia coordinate</button></div>
  <dl class="facts">${[["Comune",a.comune??"fuori dai comuni elaborati"],["Priorità di verifica",num(a.priority)+" su 100"],["Confidenza della forma",num(a.confidence)+" su 100"],["Dimensioni",`${num(a.length)} × ${num(a.width)} m`],["Rilievo",a.relief==null?"non applicabile":num(a.relief,1)+" m"],["Quota",num(a.elev)+" m"],["Pendenza",num(a.slope)+" gradi"],["Coordinate",`${a.lat}, ${a.lon}`],["Distanza da me",me?dist(a):"posizione spenta"]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
  <h2>Confronto</h2><div class="pics" id="pics"></div>
  <h2>La tua nota sul posto</h2><label>Classe <select id="nc"><option value="">Lascia ${a.cls}</option>${Object.entries(CLS).map(([c,t])=>`<option value="${c}" ${n?.cls==c?"selected":""}>${c}, ${t.toLowerCase()}</option>`).join("")}</select></label><textarea id="nt" aria-label="Nota" placeholder="Cosa si vede: terra, roccia, muro, uso attuale">${esc(n?.text)}</textarea><div class="row"><button id="ns" class="pri">Salva la nota</button></div>
  ${li("Spiegazioni alternative",a.alternatives)}${li("Beni noti coincidenti",a.known)}${li("Indizi storici",a.hints)}<h2>Sito noto più vicino</h2><p>${esc(a.nearest_site)}, a ${num(a.nearest_site_m/1000,1)} km</p>${li("Perché questa confidenza",a.reasons)}${li("Perché questa priorità",a.priority_reasons)}<p>${a.id}</p>`);
  $("#cp").onclick=async()=>{try{await navigator.clipboard.writeText(`${a.lat}, ${a.lon}`);say("Coordinate copiate")}catch{say("Copia non riuscita: tieni premuto sulle coordinate per selezionarle")}};
  $("#ns").onclick=()=>{const t=$("#nt").value.trim(),c=$("#nc").value;if(t||c)notes[id]={cls:c,text:t,date:new Date().toISOString(),lat:a.lat,lon:a.lon};else delete notes[id];if(store.set("note",notes)){say(t||c?"Nota salvata su questo telefono":"Nota eliminata");draw()}else say("Nota non salvata: memoria del telefono piena o navigazione privata")};pics(a)}
function go2map(){const a=D.items.find(q=>q.id==sel);document.querySelectorAll("nav button").forEach(b=>b.dataset.p=="map"?b.setAttribute("aria-current",true):b.removeAttribute("aria-current"));
  const z=Math.max(map.getZoom(),17),w=innerWidth>=700&&innerWidth>innerHeight,p=map.project([a.lat,a.lon],z).add(w?[200,0]:[0,map.getSize().y*.28]);map.setView(map.unproject(p,z),z,{animate:false})}
async function pics(a){const c=L.CRS.EPSG3857.project(L.latLng(a.lat,a.lon)),r=Math.max(70,a.length*1.1)/Math.cos(a.lat*Math.PI/180),b=[c.x-r,c.y-r,c.x+r,c.y+r],h=20037508.342789244;let d="";const ring=q=>{d+=q.map(([x,y],i)=>{const t=L.CRS.EPSG3857.project(L.latLng(y,x));return(i?"L":"M")+((t.x-b[0])/(2*r)*100).toFixed(1)+" "+((b[3]-t.y)/(2*r)*100).toFixed(1)}).join("")};
  (function w(q){typeof q[0]?.[0]=="number"?ring(q):Array.isArray(q[0])&&q.forEach(w)})(a.g.coordinates);const s=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  $("#pics").innerHTML=Object.entries(WEB).map(([k,v])=>`<figure><div><img alt="${v[0]} attorno all'anomalia" src="${url(k,b,400)}" onerror="this.parentNode.nextSibling.textContent+=': serve rete';this.remove()">${s}</div><figcaption>${v[0]}</figcaption></figure>`).join("");
  const z=17,S=2*h/2**z,cv=document.createElement("canvas");cv.width=cv.height=400;const g=cv.getContext("2d"),m=400/(2*r);
  const xy=[];for(let x=Math.floor((b[0]+h)/S);x<=(b[2]+h)/S;x++)for(let y=Math.floor((h-b[3])/S);y<=(h-b[1])/S;y++)xy.push([x,y]);
  try{await Promise.all(xy.map(async([x,y])=>{const q=await tileBlob("microrilievo",z,x,y);if(q){const i=await createImageBitmap(q);g.drawImage(i,(x*S-h-b[0])*m,(b[3]-(h-y*S))*m,S*m+.5,S*m+.5)}}))}catch{}
  if(sel!=a.id)return;const f=document.createElement("figure");f.innerHTML=`<div><img alt="Microrilievo attorno all'anomalia" src="${cv.toDataURL("image/jpeg",.85)}">${s}</div><figcaption>Microrilievo LiDAR</figcaption>`;$("#pics")?.prepend(f)}

async function info(){sheet("Info",`<div class="verdict"><p><strong>Sono ipotesi da verificare, non scoperte.</strong> La forma del terreno da sola non dimostra che qualcosa sia antico.</p></div>
  <p>${esc(D.title)}, elaborazione del ${D.date}. ${D.items.length.toLocaleString("it")} anomalie, ${D.items.filter(a=>a.review).length} guardate a vista.</p>
  <h2>Uso senza rete</h2><p id="os"></p><label>Zona da scaricare ${zona("dz","Tutti i comuni")}</label><progress id="pr" hidden max="1" value="0"></progress><div class="row"><button id="dl" class="pri">Scarica il rilievo</button></div>
  <h2>Le tue note</h2><p>${Object.keys(notes).length} salvate solo su questo telefono. Esportale ogni tanto: cancellando l'app si perdono.</p><div class="row"><button id="ex" ${Object.keys(notes).length?"":"disabled"}>Esporta le note</button></div>
  <h2>Classi</h2><ul style="list-style:none;padding:0">${Object.entries(CLS).map(([c,t])=>`<li class="ck"><span class="cls ${c}">${c}</span>${t}</li>`).join("")}</ul>
  <h2>Sul posto</h2><p>Niente scavi, raccolta di reperti o metal detector: servono autorizzazioni. Chiedi il permesso ai proprietari. Un ritrovamento fortuito si lascia dov'è e si denuncia entro 24 ore.</p>
  <h2>Posizione e dati</h2><p>La tua posizione resta sul telefono. Le ortofoto e la carta IGM arrivano dai server della Regione Siciliana, che ricevono la zona di mappa richiesta.</p>
  <p>Fonti: LiDAR MASE, Piano Straordinario di Telerilevamento, CC BY 4.0, rielaborato; beni noti, Regione Siciliana SITR, CC BY 4.0.</p>`,true);
  let L2,tot;const pickz=()=>{const c=D.comuni?.find(q=>q.n==$("#dz")?.value);L2=c?c.p.map(k=>P[k]):Object.values(P);tot=L2.reduce((s,p)=>s+p.n,0)},mb=v=>num(v/1e6)+" MB",ok="caches" in window&&"serviceWorker" in navigator;
  pickz();const state=async()=>{const have=new Set((await(await caches.open("rilievo")).keys()).map(q=>q.url)),miss=L2.filter(p=>!have.has(new URL(p.f,location).href));return[miss,miss.reduce((s,p)=>s+p.n,0)]};
  if(!ok){$("#os").textContent="Questo browser non permette l'uso senza rete.";$("#dl").disabled=true}
  else{const show=async()=>{const[m,b]=await state();if($("#os")){$("#os").textContent=m.length?`Le zone già viste restano disponibili. Mancano ${mb(b)} su ${mb(tot)}: meglio scaricarli con il Wi-Fi.`:`Il rilievo di questa zona è sul telefono (${mb(tot)}).`;$("#dl").disabled=!m.length}};$("#dz").onchange=()=>{pickz();show()};await show();
    if($("#dl"))$("#dl").onclick=async()=>{const[m,b]=await state(),c=await caches.open("rilievo");let done=0,bad=0;navigator.storage?.persist?.();$("#dl").disabled=true;$("#pr").hidden=false;const q=[...m];
      await Promise.all([1,2,3,4].map(async()=>{for(let p;p=q.shift();){try{const r=await fetch(p.f);if(!r.ok)throw 0;await c.put(p.f,r)}catch{bad++}done+=p.n;if($("#pr"))$("#pr").value=done/b}}));if($("#pr"))$("#pr").hidden=true;say(bad?`${bad} file non scaricati. Controlla rete e spazio libero, poi riprova.`:"Rilievo scaricato: ora funziona senza rete");show()}}
  if($("#ex"))$("#ex").onclick=async()=>{const q=s=>`"${String(s??"").replace(/"/g,'""')}"`,t="\ufeff"+[["id","classe","nota","data","lat","lon"],...Object.entries(notes).map(([i,n])=>[i,n.cls,n.text,n.date,n.lat,n.lon])].map(r=>r.map(q).join(";")).join("\r\n"),f=new File([t],"note_archaeo_scan.csv",{type:"text/csv"});
    if(navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click()}}

let w=null,first;function gps(on){if(!on){navigator.geolocation.clearWatch(w);w=null;me=null;pos.clearLayers();$("#gps").setAttribute("aria-pressed",false);return}
  if(!navigator.geolocation)return say("Posizione non disponibile su questo browser");if(w!=null)return;first=true;$("#gps").setAttribute("aria-pressed",true);
  w=navigator.geolocation.watchPosition(p=>{me=L.latLng(p.coords.latitude,p.coords.longitude);pos.clearLayers();L.circle(me,{pane:"me",radius:p.coords.accuracy,color:"#0a66ff",weight:1,fillOpacity:.12,interactive:false}).addTo(pos);L.circleMarker(me,{pane:"me",radius:8,color:"#fff",weight:3,fillColor:"#0a66ff",fillOpacity:1,interactive:false}).addTo(pos);
    if(first){first=false;if(tab=="list")list();else if(!sel){map.setView(me,16);if(!L.geoJSON(D.area).getBounds().contains(me))say("Sei fuori dall'area elaborata")}}},
    e=>{gps(false);say(e.code==1?"Posizione negata. Puoi attivarla in Impostazioni, Privacy, Localizzazione, Safari.":"Posizione non trovata. Riprova all'aperto.",6000)},{enableHighAccuracy:true,maximumAge:5000,timeout:30000})}
$("#gps").onclick=()=>gps(w==null);

(async()=>{try{say("Carico le anomalie…",0);const j=f=>fetch(f).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});[D,P]=await Promise.all([j("dati.json"),j("rilievo.json")]);say("");
  const b=L.geoJSON(D.area,{interactive:false,pane:"known",style:{color:"#12332c",weight:2,dashArray:"6 5",fill:false}}).addTo(map).getBounds();for(const c of D.comuni||[])L.geoJSON(c.g,{interactive:false,pane:"known",style:{color:"#12332c",weight:1,opacity:.7,fill:false}}).addTo(map);map.fitBounds(b,{animate:false});map.setMaxBounds(b.pad(1.5));layers();known();draw()}
  catch(e){say("Dati non caricati. Controlla la rete e riapri l'app.",0)}if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{})})();
