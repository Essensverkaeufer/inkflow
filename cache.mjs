import { writeFileSync, readdirSync } from "node:fs";
const assets = [
  "./",
  "./index.html",
  "./192.png",
  "./512.png",
  "./manifest.webmanifest",
  ...readdirSync("dist/assets").map((s) => "./assets/" + s),
];
writeFileSync(
  "dist/sw.js",
  `const prefix='inkflow:'+self.registration.scope+':'
const key=prefix+'${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(assets)})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}`,
);
