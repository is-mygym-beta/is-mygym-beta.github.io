const C='mygym-beta-v1.064-beta.11-55d02401e2fdca51';
const FILES=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>r.ok?c.put(f,r):null)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mygym-beta-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.endsWith('tasas.json')||u.pathname.indexOf('/gen/')>=0)return;
  const nav=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  if(nav){
    const manual=r.mode!=='navigate'&&u.searchParams.has('v');
    const build=u.searchParams.get('build');
    const cache=caches.open(C);
    const saved=cache.then(c=>c.match('./index.html'));
    // La comprobación manual nunca debe responder con la copia local.
    const net=(async()=>{
      if(build&&r.mode==='navigate'){
        const hit=await saved;
        if(hit&&(await hit.clone().text()).includes('<!--bid:'+build+'-->'))return hit;
      }
      const url=new URL('./index.html',self.location);
      url.searchParams.set('v',u.searchParams.get('v')||Date.now());
      const res=await fetch(url,{cache:'no-store'});
      if(!res.ok)throw Error('HTTP '+res.status);
      const html=await res.clone().text();
      if(!html.includes('<!--ver:')||!html.includes('<!--bid:'))throw Error('Invalid build');
      const c=await cache;
      await c.put('./index.html',res.clone()).catch(()=>{});
      return res;
    })();
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(manual?net:Promise.race([net,new Promise((_,reject)=>setTimeout(reject,4000))])
      .catch(async()=>await saved||net));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).catch(()=>caches.match('./index.html'))));
});
