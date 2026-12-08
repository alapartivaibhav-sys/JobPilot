const CACHE='jobpilot-shell-v3';
const SHELL=['./','./index.html','./style.css','./data.js','./app.js','./pilot.js','./manifest.webmanifest'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('jobpilot-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin) return;
  if(!SHELL.some(item=>new URL(item,self.location.href).pathname===url.pathname)) return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok && !response.redirected) event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,response.clone())));
    return response;
  }).catch(async()=>await caches.match(event.request)||Response.error()));
});
