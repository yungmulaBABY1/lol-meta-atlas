// Same-origin, checksum-verified static JSON with retryable failures and request deduplication.
export function createLoader(index, fetcher=globalThis.fetch, observer=()=>{}) {
  const pending=new Map();
  async function load(id) {
    if(!index[id])throw Error('Unknown data part');
    if(pending.has(id))return pending.get(id);
    const task=(async()=>{
      const entry=index[id];
      observer(id,0,'requested');
      const response=await fetcher(new URL(entry.path,import.meta.url));
      if(!response.ok)throw Error('Data download failed');
      const text=await response.text(),bytes=new TextEncoder().encode(text);
      if(bytes.byteLength!==entry.bytes)throw Error('Data length did not match');
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
      if(digest!==entry.sha256)throw Error('Data identity did not match');
      const value=JSON.parse(text);observer(id,entry.bytes,'loaded');return value;
    })();
    pending.set(id,task);
    try{return await task;}catch(error){pending.delete(id);throw error;}
  }
  return {load};
}

export function showFailure(node,message,retry) {
  node.replaceChildren();node.hidden=false;node.setAttribute('role','status');
  const text=document.createElement('p');text.textContent=message;node.appendChild(text);
  const button=document.createElement('button');button.type='button';button.textContent='Retry loading';button.onclick=retry;node.appendChild(button);
}

export function observeLoaded(id,bytes,phase='loaded') {
  const body=document.body;
  if(phase==='requested'){body.dataset.atlasRequestedParts=body.dataset.atlasRequestedParts?body.dataset.atlasRequestedParts+','+id:id;return;}
  body.dataset.atlasLoadedParts=body.dataset.atlasLoadedParts?body.dataset.atlasLoadedParts+','+id:id;
  body.dataset.atlasLoadedBytes=String(Number(body.dataset.atlasLoadedBytes||0)+bytes);
}
