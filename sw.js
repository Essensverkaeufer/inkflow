const prefix='inkflow:'+self.registration.scope+':'
const key=prefix+'1797698574671'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","./index.html","./192.png","./512.png","./manifest.webmanifest","./assets/index-BeELrLJ4.css","./assets/index-lZ9VDOb2.js","./assets/worker-CexSLR6m.js"])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}