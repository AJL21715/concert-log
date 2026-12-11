// Keeps a copy of the app so it opens with no signal. Always tries the network first so updates arrive.
const CACHE='concert-log-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./manifest.webmanifest','./icon-192.png'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // no-store: skip the browser's own 10 minute copy, so a new version shows up the next time the app is opened
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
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
