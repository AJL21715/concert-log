// Keeps a copy of the app so it always opens: with no signal, with weak signal, and when the site itself is broken.
// It asks the network first so updates arrive, but only for a moment, and only a good answer ever replaces the saved copy.
const CACHE='concert-log-v2',WAIT=2500;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./manifest.webmanifest','./icon-192.png'].map(u=>new Request(u,{cache:'reload'})))))});
// photos are kept in a cache of their own (cl-media), which is left alone
self.addEventListener('activate',e=>e.waitUntil(caches.delete('concert-log-v1').then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const at=u.origin+u.pathname;
  // no-store: skip the browser's own 10 minute copy, so a new version shows up the next time the app is opened
  const net=fetch(e.request,{cache:'no-store'}).then(async r=>{
    if(r.ok&&!r.redirected)await caches.open(CACHE).then(c=>c.put(at,r.clone())).catch(()=>{});
    return r;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const c=await caches.open(CACHE).catch(()=>null),saved=c&&(await c.match(at)||(e.request.mode==='navigate'?await c.match('./'):null));
    if(!saved)return net;
    const good=net.then(r=>r.ok?r:saved,()=>saved);
    return Promise.race([good,new Promise(ok=>setTimeout(()=>ok(saved),WAIT))]);
  })());
});
// Concert day notifications. The message arrives encrypted from the scheduled job in the data repo.
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){}
  e.waitUntil(self.registration.showNotification(String(d.title||'Concert Log'),{body:String(d.body||''),tag:String(d.tag||'concert-log'),icon:/^https:\/\/[^\s"'<>]+$/.test(d.icon||'')?d.icon:'icon-192.png',badge:'badge-96.png'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>x.url.startsWith(self.registration.scope));return c?c.focus():self.clients.openWindow('./')}));
});
