// Piano étoilé · V1.33 — migration du cache de la V1.31/V1.32.
'use strict';
const BUILD=33;
const CACHE='piano-etoile-v33-20261218b';
const SHELL=['./index.html','./piano-calibration.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  // Ne jamais activer un cache contenant une ancienne version de l'HTML.
  const indexURL=new URL('./index.html',self.registration.scope);
  const index=await fetch(new Request(indexURL,{cache:'reload'}));
  if(!index.ok||!(await index.clone().text()).includes('const APP_BUILD='+BUILD+';'))throw Error('Le nouveau build n’est pas encore accessible.');
  await cache.put(indexURL,index);
  await cache.addAll(SHELL.slice(1).map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  // Migration unique : les anciennes applications parfois bloquées doivent recevoir le nouveau contrôleur.
  await self.skipWaiting();
 }catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('piano-etoile-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==self.location.origin)return;
 const versionURL=new URL('./version.json',self.registration.scope);
 if(u.pathname===versionURL.pathname){event.respondWith(fetch(request,{cache:'no-store'}));return}
 if(request.mode==='navigate'){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(new URL('./index.html',self.registration.scope)))||fetch(request)));
  return;
 }
 if(SHELL.some(f=>new URL(f,self.registration.scope).href===u.href)){
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(request))||fetch(request)));
 }
});
