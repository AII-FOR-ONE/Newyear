// Only opaque ciphertext goes to Supabase. Never send the URL fragment.
const endpoint = "https://fzudunigqgulufjxbecc.supabase.co/rest/v1/orbit_letters";
const apikey = "sb_publishable_oMwHgHILxNZCl5Ql3d-p2Q_oxLk1iT-";
const b64 = a => btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const bytes = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));
const alg='AES-GCM';
async function request(id,body) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try {
    const r=await fetch(endpoint+(body?'':'?id=eq.'+id+'&select=body'),{
      method:body?'POST':'GET',cache:'no-store',signal:controller.signal,
      headers:{apikey,'Content-Type':'application/json','x-letter-id':id},
      body:body?JSON.stringify({id,body}):undefined
    });
    if (!r.ok) throw new Error('Delivery failed');
    if (!body) return (await r.json())[0]?.body;
  } finally {clearTimeout(timer)}
}
export async function sendLetter(data) {
  const raw=crypto.getRandomValues(new Uint8Array(32));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await crypto.subtle.importKey('raw',raw,alg,false,['encrypt']);
  const plain=new TextEncoder().encode(JSON.stringify(data));
  const cipher=await crypto.subtle.encrypt({name:alg,iv},key,plain);
  const body=b64([...iv,...new Uint8Array(cipher)]);
  const id=crypto.randomUUID();
  try {
    await request(id,body);
    if (await request(id)!==body) throw new Error('Readback failed');
    return '#v1.'+id+'.'+b64(raw);
  } catch {
    // Portable fallback for database outages.
    return '#inline.'+body+'.'+b64(raw);
  }
}
export async function openLetter(hash) {
  if(hash.length>6000) throw new Error('Oversize');
  const [version,ref,secret,...rest]=hash.slice(1).split('.');
  if (rest.length||!ref||!secret||secret.length!==43) throw new Error('Link invalid');
  let body;
  if (version==='v1' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref)) body=await request(ref);
  if (version==='inline') body=ref;
  if (!body) throw new Error('Unavailable');
  const packed=bytes(body);
  const key=await crypto.subtle.importKey('raw',bytes(secret),alg,false,['decrypt']);
  const result=await crypto.subtle.decrypt({name:alg,iv:packed.slice(0,12)},key,packed.slice(12));
  const d=JSON.parse(new TextDecoder().decode(result));
  for (const [k,len] of Object.entries({to:40,from:40,message:500})) {
    if(typeof d[k]!=='string'||d[k].length>len) throw new Error('Malformed letter');
  }
  return d;
}
