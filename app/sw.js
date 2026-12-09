// Service worker de NuTraining: permite instalar la app en el celular y abrirla sin conexión.
// Siempre pide primero la versión nueva a la red (así nunca queda una versión vieja) y, si no hay
// internet, usa la última copia guardada. Nunca guarda llamadas a la API ni datos de Supabase.
const CACHE='nt-app-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./manifest.webmanifest','./app-icono/icono-192.png'])).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith('/app/'))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok&&res.type==='basic'){const copia=res.clone();caches.open(CACHE).then(c=>c.put(r,copia));}return res;})
  .catch(async()=>(await caches.match(r))||(r.mode==='navigate'?await caches.match('./'):Response.error())));
});
