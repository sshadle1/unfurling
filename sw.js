const cacheName = 'unfurling-shell-7';
const assets = [
  './',
  './index.html',
  './style.css',
  './config.js',
  './supabase.js',
  './defaults.js',
  './app.js',
  './sync.js',
  './app.webmanifest',
  './fern180.png',
  './fern192.png',
  './fern512.png'
];

const paths=new Set(assets.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName)
  .then(c=>c.addAll([...paths].map(url=>new Request(url,{cache:'reload'}))))
  .then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(keys=>Promise.all(keys.filter(k=>/^unfurling-shell-[123456]$/.test(k)).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!paths.has(e.request.url))return;
  e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request))||fetch(e.request)));
});
