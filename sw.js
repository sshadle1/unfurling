const cacheName='unfurling-shell-1'
const assets=['./','index.html','style.css','app.js','editor.js','sync.js','config.js','supabase.js','fern180.png','fern192.png','fern512.png','app.webmanifest']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.search||!assets.some(a=>new URL(a,self.registration.scope).href===u.href))return
 e.respondWith(fetch(e.request).then(async r=>{
  if(!r.ok)throw Error()
  const c=await caches.open(cacheName);await c.put(e.request,r.clone());return r
 }).catch(()=>caches.match(e.request)))
}
