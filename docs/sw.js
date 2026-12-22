// Gradus service worker: keeps the app working without signal.
const V='gradus-20261222011525';
const FILES=['./','index.html','fb.js','xlsx.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const nav=e.request.mode==='navigate';
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(nav?'index.html':e.request);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(nav?'index.html':e.request,r.clone());return r}).catch(()=>hit);
    return hit||net}))});
