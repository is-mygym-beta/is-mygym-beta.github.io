const C='mygym-beta-v1.064-beta.54-90173c03d751e8d7';
const FILES=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
const release=C.match(/v[0-9.]+-beta[.]([0-9]+)/)?.[0];
function valid(html){
  if(!html.includes('<!--bid:')||!html.includes('<!--ver:'))return false;
  if(!release)return true;
  const version=html.match(/<!--ver:(v[0-9.]+-beta[.][0-9]+)-->/)?.[1];
  return version&&version.localeCompare(release,'en',{numeric:true})>=0;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  const res=await fetch('./index.html?v='+encodeURIComponent(C),{cache:'no-store'});
  if(!res.ok||!valid(await res.clone().text()))throw Error('Missing release');
  await c.put('./index.html',res);
  await Promise.allSettled(FILES.slice(2).map(async f=>{
    const asset=await fetch(f,{cache:'reload'});
    if(asset.ok)await c.put(f,asset);
  }));
  await self.skipWaiting();
})()));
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
      if(!valid(html))throw Error('Invalid build');
      const c=await cache;
      await c.put('./index.html',res.clone()).catch(()=>{});
      return res;
    })();
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(manual?net:Promise.race([net,new Promise((_,reject)=>setTimeout(reject,build?90000:4000))])
      .catch(async()=>await saved||net));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(x=>x||fetch(r).catch(()=>caches.match('./index.html'))));
});

// mygym-release v1.064-beta.54 mya8k3gh
// beta-publisher xxml1-PYLXMX46ue0aDJcd3mw1wwMqDRhpj753L9guc
