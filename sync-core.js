// Données personnelles synchronisables. Les secrets, jetons et caches de fournisseurs sont exclus.
export const groups={
  preferences:['waka.dashboard','theme','agv','carnet_cuisine_active_id_v1'],
  idees:['waka.ideas'],
  series:['data','cache','country'],
  japonais:['nj'], qiyana:['qfav'], musique:['pt','ptg','ptq','ptqg'],
  partitions:[], tablatures:[]
};
const databases={partitions:'piano-trainer',tablatures:'guitar-trainer'};
const utf8=new TextEncoder();
export async function hash(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
function files(name,rows){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(databases[name],1);
    req.onupgradeneeded=()=>req.result.createObjectStore('f',{keyPath:'name'});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('f',rows?'readwrite':'readonly'),store=tx.objectStore('f');
      let q;
      tx.oncomplete=()=>{db.close();resolve(q?.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
      if(rows){store.clear();for(const row of rows)store.put(row)}
      else q=store.getAll();
    };
  });
}
function to64(buf){
  const bytes=new Uint8Array(buf);let s='';
  for(let i=0;i<bytes.length;i+=24576)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return s;
}
export async function readLocal(name){
  if(databases[name]) return (await files(name)).map(r=>[r.name,to64(r.buf)]);
  const values={};
  for(const key of groups[name]){
    const raw=localStorage.getItem(key);
    if(raw===null)continue;
    if(key==='cache'){
      // Ne pas propager les horodatages des rafraîchissements TMDB.
      const cache=JSON.parse(raw),shows=JSON.parse(values.data||'{}').shows||{};
      values.cache=JSON.stringify(Object.fromEntries(Object.keys(shows).filter(id=>cache[id]).map(id=>[id,{eps:cache[id].eps,v:2}])));
    }else values[key]=raw;
  }
  return values;
}
export async function restore(name,values){
  if(databases[name]){
    const rows=values.map(([name,data])=>({name,buf:Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer}));
    await files(name,rows);
  }else{
    const before=groups[name].map(k=>[k,localStorage.getItem(k)]);
    function set(k,v){if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}
    try{for(const k of groups[name])set(k,values[k])}
    catch(e){for(const [k,v] of before)set(k,v);throw e}
  }
}
export async function encode(values){
  const bytes=utf8.encode(JSON.stringify(values));
  const compressed=typeof CompressionStream!=='undefined';
  const data=compressed?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()):bytes;
  return {data,compressed,hash:await hash(bytes)};
}
export async function decode(data,meta){
  const bytes=meta.compressed?new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):data;
  if(await hash(bytes)!==meta.hash)throw Error('Copie Firebase incomplète');
  return JSON.parse(new TextDecoder().decode(bytes));
}
export function releases(values){
  const shows=JSON.parse(values.data||'{}').shows||{},cache=JSON.parse(values.cache||'{}');
  const unique=new Map();
  for(const [id,s] of Object.entries(shows)){
    if(!s.calendar)continue;
    for(const [season,ep,label,date] of cache[id]?.eps||[]){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(season)||!Number.isInteger(ep))continue;
      const code='S'+String(season).padStart(2,'0')+'E'+String(ep).padStart(2,'0');
      unique.set(id+':'+code,{date,title:s.name+' · '+code+(label?' — '+label:'')});
    }
  }
  return [...unique.values()];
}
export function direction(local,remote,base,empty){
  if(local===remote)return 'same';
  if(!remote)return base?'conflict':empty?'skip':'push';
  if(!base)return empty?'pull':'conflict';
  if(remote===base)return 'push';
  if(local===base)return 'pull';
  return 'conflict';
}
