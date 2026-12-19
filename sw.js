// Guscio dell'app e rilievo conservati sul telefono: dopo la prima apertura funziona senza rete.
const V="guscio-c8a5cdffd1",DATI="rilievo",FILES=["./", ".gitattributes", "app.css", "app.js", "dati.json", "icona-180.png", "icona-192.png", "icona-512.png", "leaflet.css", "leaflet.js", "manifest.webmanifest", "rilievo.json"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("guscio-")&&k!=V)await caches.delete(k);
  const r=await caches.match("rilievo.json"),ok=r?new Set(Object.values(await r.json()).map(p=>new URL(p.f,self.registration.scope).href)):null,c=await caches.open(DATI);   // pacchetti di versioni precedenti
  if(ok)for(const q of await c.keys())if(!ok.has(q.url))await c.delete(q);await self.clients.claim()})()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!="GET"||u.origin!=location.origin)return;      // ortofoto e carte IGM restano in rete
  if(u.pathname.includes("/rilievo/"))return e.respondWith(caches.open(DATI).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});return r}));
  e.respondWith(caches.open(V).then(async c=>await c.match(e.request.mode=="navigate"?"./":e.request,{ignoreSearch:true})||fetch(e.request)))});
