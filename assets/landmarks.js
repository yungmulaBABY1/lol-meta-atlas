'use strict';
(function(root){
  const groupLabels={system:'System changes',ranked_queue:'Ranked queue context',solo_queue:'Solo-queue accounts',professional:'Professional records',unknown:'Mixed-scope accounts'};
  const displayTitle=item=>item?.display_title||item?.title||item?.label||'';
  const evidentiarySubtitle=item=>item?.evidentiary_subtitle||'';
  function asExport(item,sources=[]){return {schema:'NEW25_DOCUMENTARY_EXPORT_1',record:JSON.parse(JSON.stringify({...item,display_title:displayTitle(item),evidentiary_subtitle:evidentiarySubtitle(item)})),source_records:JSON.parse(JSON.stringify(sources)),export_scope:'Documentary record only; no statistical match, era interval or effect estimate.'};}
  function downloadRecord(item,sources=[]){const blob=new Blob([JSON.stringify(asExport(item,sources),null,2)+'\n'],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='meta-atlas-'+item.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function yearOf(key,source){return source==='long'?key.slice(0,4):String(2010+Number(key.split('.')[0]));}
  function target(item,context){
    if(!item)return {kind:'none'};
    if(item.domain==='professional'||item.kind!=='system'&&item.domain!=='solo_queue'&&item.domain!=='ranked_queue')return {kind:'scope',message:item.domain==='professional'?'This record concerns professional play or format. Professional statistics are a separate layer; the ranked histories here do not measure it.':'These accounts mix populations. They cannot define a comparable statistical cohort in these histories.'};
    if(context.source==='championgg'&&item.patch_keys.length){
      const compare=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1];};
      if(item.patch_keys.every(p=>compare(p,context.keys[0])<0||compare(p,context.keys.at(-1))>0))return {kind:'outside',message:`The documented patch ${item.patch_keys.join(', ')} is outside this source’s ${context.keys[0]}–${context.keys.at(-1)} coverage. The historical sources remain available below.`};
    }
    const year=item.browse_year||item.anchor.slice(0,4),indices=context.keys.map((k,i)=>yearOf(k,context.source)===year?i:-1).filter(i=>i>=0);
    if(!indices.length)return {kind:'outside',year,message:`This source has no observations in ${year}. The historical sources remain available below.`};
    if(indices.length<4)return {kind:'sparse',year,message:'This year has too few source slots for the existing four-slot chart window. Use the native observation controls.'};
    const exact=context.source==='championgg'?item.patch_keys.map(p=>context.keys.indexOf(p)).find(i=>i>=0):undefined;
    return {kind:'window',year,start:indices[0],end:indices.at(-1),index:exact===undefined?indices[0]:exact,
      message:context.source==='long'?`Browse recorded dates in ${year}. The first source observation in the year is selected; no patch-to-date match is inferred.`:`Browse the ${year} native patch sequence${exact===undefined?'':', selecting the documented patch label'}. Patch order does not establish gameplay dates.`};
  }
  function tableHref(source,policy,key,first,last,role='top'){
    const p=new URLSearchParams({sv:'1',chapter:source,role,from:first,to:last,view:'tables',elig:policy});
    p.set(source==='long'?'date':'patch',key);return (source==='long'?'index.html':'championgg.html')+'#'+p.toString();
  }
  function mount({parent,data,readContext,browse}){
    const box=document.createElement('details');box.className='era-nav';box.id='eraNavigator';
    box.innerHTML='<summary>Eras and system changes</summary><div class="era-nav-body"><p>Explore source-based landmarks, then open the underlying observations.</p><label for="eraSelect">Historical landmark</label><select id="eraSelect"><option value="">Choose an era or system change</option></select><div id="eraSelection" aria-live="polite"></div><p class="era-nav-note">Browse windows are calendar years, not verified era boundaries. The collection is partial. <a href="timeline.html">Open the historical timeline</a></p></div>';
    parent.appendChild(box);const select=box.querySelector('select'),content=box.querySelector('#eraSelection');
    for(const [kind,label]of Object.entries(groupLabels)){
      const rows=data.items.filter(x=>(x.kind==='system'?'system':x.domain)===kind);if(!rows.length)continue;
      const group=document.createElement('optgroup');group.label=label;
      for(const row of rows){const option=document.createElement('option');option.value=row.id;option.textContent=displayTitle(row);group.appendChild(option);}select.appendChild(group);
    }
    const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
    function render(){
      const item=data.items.find(x=>x.id===select.value);if(!item){content.innerHTML='';return;}
      const t=target(item,readContext());
      const category=item.kind==='system'?'Documented system change':groupLabels[item.domain];
      content.innerHTML=`<article class="era-card"><p class="era-nav-category">${esc(category)}${item.status==='PROVISIONAL'?' · provisional account':''}</p><h3>${esc(displayTitle(item))}</h3><p class="era-nav-note">${esc(evidentiarySubtitle(item))}</p><p>${esc(item.description)}</p><p class="era-nav-note">${esc(item.date_label)}${item.kind==='system'?' · Documentary anchor, not verified gameplay activation.':' · Documentary date, not an era start/end.'}</p><p>${esc(t.message)}</p>${t.kind==='window'?`<button type="button" id="eraBrowse">Explore ${t.year}</button><p class="era-nav-note">This changes the visible window and selected observation. No era average or event effect is calculated.</p>`:''}<button type="button" id="eraDownload">Download event details</button><details class="era-evidence"><summary>Sources and qualifications</summary><ul>${item.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>${s.date?' · '+esc(s.date):''}${s.capture?' · archived capture '+esc(s.capture):''}</li>`).join('')}</ul>${item.qualifications.map(x=>`<p class="era-nav-note">${esc(x)}</p>`).join('')}${item.kind==='system'?'':`<a href="timeline.html?landmark=${encodeURIComponent(item.id)}">Read the historical evidence</a>`}</details></article>`;
      box.querySelector('#eraDownload').onclick=()=>downloadRecord(item,item.sources);
      const button=box.querySelector('#eraBrowse');if(button)button.onclick=()=>{const current=target(item,readContext());if(current.kind==='window')browse(current);};
    }
    select.onchange=()=>{const u=new URL(location.href);if(select.value)u.searchParams.set('landmark',select.value);else u.searchParams.delete('landmark');history.replaceState(null,'',u);render();};
    const selected=new URL(location.href).searchParams.get('landmark');if(selected&&data.items.some(x=>x.id===selected)){select.value=selected;box.open=true;}
    render();return {refresh:render,box};
  }
  const api={target,tableHref,yearOf,mount,displayTitle,evidentiarySubtitle,asExport,downloadRecord};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AtlasLandmarks=api;
})(typeof window!=='undefined'?window:globalThis);
