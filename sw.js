const C='coquito-ruta-v188';
const F=['./','index.html','admin.html','dueno.html','cuenta.html','manifest.json','manifest-oficina.json','manifest-dueno.json','manifest-cuenta.json','icon.svg','patron.svg','logo.svg','logo-b.svg','marca.js','qr.js','historial.js','cobros.js','anotar.js','vehiculos.js','transporte.js','cobrar.js','mundo.js','agentes.js','gastos.js','ayuda.js','alcanza.js','cierre.js','micaja.js','caja.html','manifest-caja.json','compara.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
// Primero la red (siempre la versión nueva); sin señal, lo guardado. Nunca guarda las respuestas de la hoja.
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin&&!u.host.includes('fonts.g'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match(u.pathname.split('/').pop()||'index.html').then(x=>x||caches.match('index.html')))))});

// al tocar el aviso del celular llave, abre la app para aprobar
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{const c=L.find(x=>/dueno|admin/.test(x.url))||L[0];return c?c.focus():self.clients.openWindow('dueno.html')}))});
