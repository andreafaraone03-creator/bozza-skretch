addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
const stored=()=>new Promise(ok=>{const r=indexedDB.open('anteprima',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ok(null);r.onsuccess=()=>{const g=r.result.transaction('k').objectStore('k').get('k');g.onsuccess=()=>{r.result.close();ok(g.result||null)};g.onerror=()=>ok(null)}});
let cache=null;
async function open_(url,key){
  const r=await fetch(url);if(!r.ok)throw new Error(r.status);
  const d=new Uint8Array(await r.arrayBuffer());
  const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12));
  return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip')));
}
async function manifest(){
  const s=await stored();if(!s)return null;
  if(cache&&cache.man===s.man)return cache;
  const files=await(await open_(new URL(s.man,registration.scope),s.key)).json();
  return cache={man:s.man,key:s.key,files};
}
addEventListener('fetch',e=>{
  const u=new URL(e.request.url),root=new URL(registration.scope);
  if(e.request.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
  const path=decodeURIComponent(u.pathname.slice(root.pathname.length))||'index.html';
  e.respondWith((async()=>{
    try{
      const m=await manifest(),f=m&&m.files[path];
      if(!f)return fetch(e.request);
      const r=await open_(new URL(f[0],root),m.key);
      return new Response(r.body,{headers:{'Content-Type':f[1],'Cache-Control':'no-store'}});
    }catch{return fetch(e.request)}
  })());
});
