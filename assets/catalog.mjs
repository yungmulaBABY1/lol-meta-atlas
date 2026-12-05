import {createLoader,showFailure,observeLoaded} from './load-data.mjs';
const status=document.getElementById('catalogLoadStatus'),main=document.querySelector('main');
try{
await import('./reader-labels.js');
const loader=createLoader({"catalog-reviewed":{"path":"data/catalog-reviewed.json","bytes":564583,"sha256":"1eeeb86b355dcb252ae2e94a8e87ba941ad3ccef0ea2104ef9fbdb2343353878"},"catalog-all":{"path":"data/catalog-all.json","bytes":10653627,"sha256":"bda5cabc9edf0a8035edd9834980ac0a68b21c27982f6327df34f445c8719dc9"},"catalog-timing":{"path":"data/catalog-timing.json","bytes":70214,"sha256":"2311ec23c532fbcb3fb3513994800f2044abd8f345201638953b647d30d9adb4"}},globalThis.fetch,observeLoaded);
const [REVIEWED,TIMING_DATA]=await Promise.all([loader.load('catalog-reviewed'),loader.load('catalog-timing')]);

'use strict';let EVENTS=REVIEWED;const TIMING=TIMING_DATA,T=new Map(TIMING.flatMap(g=>[[g.timing_id,g],[g.legacy_event_id,g]])),state={domain:'gameplay',set:'reviewed',date:'all',search:'',limit:60},$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function info(e){let g=T.get(e.event_id);if(g)return {date:g.documentary_calendar_date,label:g.source_date_label_raw||'Undated source update',kind:g.date_kind,scope:g.implementation_region+' / '+g.applicability};let raw=e.publication_date||e.publication_at||'',m=raw.match(/^\d{4}-\d{2}-\d{2}/);return {date:m?m[0]:'',label:raw||'No publication or effective date assigned',kind:raw?'SOURCE_PUBLICATION_LABEL':'DATE_UNRESOLVED',scope:e.region||'Region/queue scope unverified'};}
function renderCatalog(){let rows=EVENTS.filter(e=>state.set==='all'||e.record_type==='documentary_assertion').filter(e=>state.domain==='professional'?e.population_domain==='professional':state.domain==='perception'?['community_perception','recognized_meta'].includes(e.category):e.population_domain!=='professional'&&!['community_perception','recognized_meta'].includes(e.category)).filter(e=>state.date==='all'||state.date==='dated'&&info(e).date||state.date==='undated'&&!info(e).date).filter(e=>!state.search||[e.title,e.description,e.patch_raw,...e.sources.map(s=>s.source_id)].join(' ').toLowerCase().includes(state.search.toLowerCase())).sort((a,b)=>(info(a).date||'9999').localeCompare(info(b).date||'9999')||a.event_id.localeCompare(b.event_id));
$('catalogCount').textContent=`${rows.length} matching records · ${Math.min(rows.length,state.limit)} shown · ${state.set==='all'?'catalog records are not independent events':'model-reviewed assertions, not independent human adjudication'}`;
$('catalogRows').innerHTML=rows.slice(0,state.limit).map(e=>{let d=info(e);return `<article class="doc-card" data-catalog-event="${esc(e.event_id)}"><div class="doc-badges"><span class="doc-badge">${esc(e.record_type||'legacy lead')}</span><span class="doc-badge">${esc(d.kind.replaceAll('_',' '))}</span>${e.patch_raw?`<span class="doc-badge">Source patch ${esc(e.patch_raw)}</span>`:''}</div><p class="${d.date?'':'undated-label'}"><strong>${esc(d.label)}</strong></p><h2>${esc(e.title)}</h2><p>${esc(e.description)}</p><p class="caption">${esc(d.scope)}</p><p class="caption">Gameplay activation remains ${esc(e.event_date_start||'unresolved')}. Evidence: ${esc(e.evidence_state)}.</p><details><summary>Sources and locators</summary>${e.sources.map(s=>`<p><a href="${esc(s.archived_url||s.url)}" target="_blank" rel="noopener">${esc(s.source_id)} · source</a></p><p>${esc(s.exact_locator)}</p><p>${esc(s.claim_supported)}</p>`).join('')}</details></article>`}).join('')||'<p class="doc-empty">No records match this filter; this is not evidence of no events.</p>';$('catalogMore').hidden=rows.length<=state.limit;}
for(const [id,key]of [['catalogDomain','domain'],['catalogSet','set'],['catalogDate','date']])$(id).onchange=e=>{state[key]=e.target.value;state.limit=60;renderCatalog()};$('catalogSearch').oninput=e=>{state.search=e.target.value;state.limit=60;renderCatalog()};$('catalogMore').onclick=()=>{state.limit+=60;renderCatalog()};renderCatalog();

let catalogRequest=0,fullCatalog=null;
$('catalogSet').onchange=async event=>{
  const requested=event.target.value,request=++catalogRequest;event.target.value=state.set;
  if(requested==='all'&&!fullCatalog){status.hidden=false;status.textContent='Loading the complete catalog. The reviewed records remain displayed.';}
  try{
    if(requested==='all'&&!fullCatalog)fullCatalog=await loader.load('catalog-all');
    if(request!==catalogRequest)return;
    EVENTS=requested==='all'?fullCatalog:REVIEWED;state.set=requested;state.limit=60;$('catalogSet').value=requested;status.hidden=true;renderCatalog();
  }catch(_){if(request!==catalogRequest)return;showFailure(status,'The complete catalog could not be loaded. The current records are unchanged.',()=>{$('catalogSet').onchange({target:{value:requested}})});}
};
main.inert=false;main.setAttribute('aria-busy','false');status.hidden=true;document.body.dataset.atlasReady='true';
}catch(error){showFailure(status,'The source catalog could not be loaded. No empty collection has been substituted.',()=>location.reload());}
