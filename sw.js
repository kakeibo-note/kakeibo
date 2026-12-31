'use strict';
/* ネットがなくても開けるように、アプリ本体をiPadにしまっておく係。お金の記録には触らない。
   版（HAN）が変わると、新しい本体を全部そろえてから切り替える。版は「試し/han.py」で変える */
const HAN='2026.12.31-4';
const MAE='kakeibo-ipad-',HAKO=MAE+HAN;
const MONO=['index.html','style.css','keisan.js','csv.js','kiroku.js','zu.js','mihon.js','gamen.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(HAKO);
 await Promise.all(MONO.map(async u=>{const r=await fetch(`${u}?v=${HAN}`,{cache:'reload'});if(!r.ok)throw new Error(u);if(u==='gamen.js'&&!(await r.clone().text()).includes(`HAN='${HAN}'`))throw new Error('新旧が混じっています');await c.put(u,r)}));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(MAE)&&k!==HAKO)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='kirikae')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(HAKO),r=await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true});return r||fetch(e.request)})())});
