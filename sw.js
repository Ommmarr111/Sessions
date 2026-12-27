const V="sessions-v4";
const CORE=["./","./index.html","./manifest.json","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon-180.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=="sessions-data").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  const same=u.origin===location.origin;
  const font=u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com";
  if(!same&&!font)return;
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
    const net=fetch(r).then(res=>{
      if(res&&(res.ok||res.type==="opaque")){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}
      return res;
    }).catch(()=>hit||(r.mode==="navigate"?caches.match("./index.html"):Response.error()));
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net;
  }));
});
/* Daily "today's sessions" notification, from the digest saved by the page */
async function today(){
  const c=await caches.open("sessions-data"),r=await c.match("./digest");if(!r)return;
  const g=await r.json(),d=new Date(),p=n=>String(n).padStart(2,"0"),k=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),hm=p(d.getHours())+":"+p(d.getMinutes());
  if(d.getHours()<6)return;
  const s=await c.match("./shown");if(s&&await s.text()===k)return;
  const L=(g.days[k]||[]).filter(v=>v.t>hm);if(!L.length)return;
  await self.registration.showNotification(g.title+": "+L.length.toLocaleString(g.lang==="ar"?"ar-EG":"en-GB"),{body:L.map(v=>v.x).join("\n"),icon:"icon-192.png",tag:"today",lang:g.lang,dir:g.lang==="ar"?"rtl":"ltr"});
  await c.put("./shown",new Response(k));
}
self.addEventListener("periodicsync",e=>{if(e.tag==="today")e.waitUntil(today())});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window"}).then(w=>w[0]?w[0].focus():self.clients.openWindow("./")))});
