'use strict';
// Only the public app shell is cached. Never cache requests to Supabase.
const PREFIX='jarvis-forecast-monitor-shell-';
const CACHE=PREFIX+'1.2.0';
const ROOT=new URL(self.registration.scope);
const INDEX=new URL('index.html',ROOT).href;
const ASSETS=['manifest.webmanifest','icon-192.png','icon-512.png'].map(path=>new URL(path,ROOT).href);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([INDEX,...ASSETS].map(url=>new Request(url,{cache:'reload',credentials:'omit'})));
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url);
 // No API calls, POSTs, tokens or cross-origin requests are intercepted.
 if(request.method!=='GET'||u.origin!==ROOT.origin||request.headers.has('authorization'))return;
 const isHome=(u.pathname===ROOT.pathname||u.pathname===new URL(INDEX).pathname);
 if(request.mode==='navigate'&&isHome){
  event.respondWith((async()=>{
   try{
    // Always use fresh files when online, so updates aren't hidden by the cache.
    const response=await fetch(request,{cache:'no-store'});
    if(response.ok&&response.headers.get('content-type')?.includes('text/html')){
     const cache=await caches.open(CACHE);
     await cache.put(INDEX,response.clone());
    }
    return response;
   }catch{
    return (await caches.match(INDEX,{cacheName:CACHE}))||new Response('JARVIS ist offline. Bitte Internetverbindung herstellen.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   }
  })());
 }else if(ASSETS.includes(u.href)){
  event.respondWith((async()=>{
   try{return await fetch(request,{cache:'no-cache'});}
   catch{return (await caches.match(u.href,{cacheName:CACHE}))||Response.error();}
  })());
 }
});
