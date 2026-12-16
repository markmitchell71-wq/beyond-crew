import fs from "node:fs";
const shell = [
  "./",
  "./index.html",
  ...fs.readdirSync("dist/assets").map((f) => "./assets/" + f),
];
fs.writeFileSync(
  "dist/sw.js",
  `
const version='beyond-'+Date.now_PLACEHOLDER, shell=${JSON.stringify(shell)};
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('beyond-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(!u.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
 if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('./')))
 else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))
}
`.replace("Date.now_PLACEHOLDER", String(Date.now())),
);
