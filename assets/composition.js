'use strict';
(function(root){
  const labels={iqr:'Middle 50% spread (IQR)',sd:'Standard deviation',p90_minus_p10:'90th–10th percentile spread',mean:'Mean published win rate',bucket:'Selected win-rate bucket share'};
  const buckets=['<47%','47–48%','48–49%','49–50%','50–51%','51–52%','52–53%','53–54%','54–55%','>55%'];
  const bucketKeys=['lt47',...Array.from({length:8},(_,i)=>`${47+i}_to_${48+i}`),'gt55'];
  const reasons={DOCUMENTED_SAMPLE_VOLUME_TRANSITION:'Flagged sampling-volume transition',MISMATCH_comparison_segment_id:'Source queue-era boundary',t0_HELD:'Earlier observation is held',t1_HELD:'Later observation is held',t0_MISSING:'Earlier patch is missing',t1_MISSING:'Later patch is missing',EMPTY_ENDPOINT_OR_SHARED_SET:'An endpoint or the common eligible pool is empty',SMALL_SHARED_SET:'Fewer than 10 shared entries',LOW_ENDPOINT_RETENTION:'Less than 80% of one endpoint pool is shared',DATE_GAP_OUTSIDE_PRIMARY_GUARD:'Date gap exceeds the 45-day display limit',INCOMPLETE_RETAINED_ROSTER:'Published roster was not fully retained'};
  const roleNames={top:'Top',jungle:'Jungle',middle:'Mid',bottom:'Bot',support:'Support'};
  function number(x,signed=false){const v=Math.abs(x)<.005?0:x;return (signed&&v>0?'+':'')+v.toFixed(2);}
  function model(data,state,metric='iqr',breaks=[]){
    if(metric==='bucket'&&state.bucket>=10)return {kind:'unsupported',message:'Pool-change accounting is available for the original WR ranges. Overlapping thresholds are available in the tables and history chart.'};
    const date=data.meta.slots[state.idx];
    if(!data.meta.policies.includes(state.elig))return {kind:'unsupported',message:'This champion-pool rule has no composition comparison. Choose the source-check view or a pick-rate/game-count filter.'};
    const r=data.records[`${state.elig}|${state.role}|${date}`];
    if(!r)return {kind:'first',message:'There is no earlier source observation in this chapter to compare.'};
    const crossing=(breaks||[]).find(b=>r.t0<=b.before&&r.t1>=b.after);
    if(crossing)return {kind:'blocked',record:{...r,status:'BLOCKED',reasons:['SOURCE_STRUCTURAL_BREAK_'+crossing.id]},message:`This pair crosses source break ${crossing.id} (between ${crossing.before} and ${crossing.after}), so it is not compared.`};
    if(r.status!=='PASS')return {kind:r.status.toLowerCase(),record:r,message:r.reasons.map(x=>reasons[x]||x.replaceAll('_',' ')).join(' · ')};
    const key=metric==='bucket'?'bucket_fraction_'+bucketKeys[state.bucket]:metric;
    const scale=metric==='bucket'?100:1;
    if(!r.metrics[key])throw Error('Missing declared composition metric');
    const values=r.metrics[key].map(x=>x*scale);
    return {kind:'ready',record:r,metric:key,label:metric==='bucket'?`${buckets[state.bucket]} bucket share`:labels[metric],values,endpointUnit:metric==='mean'||metric==='bucket'?'%':'pp'};
  }
  function downloadObject(data,state,metric,record){return {schema:data.meta.schema,source:data.meta.source_id,selected_state:{role:state.role,eligibility_policy:state.elig,observation_id:data.meta.slots[state.idx],metric:metric==='bucket'?'bucket_fraction_'+bucketKeys[state.bucket]:metric,bucket_index:state.bucket,bucket_label:buckets[state.bucket]},pair_manifest_sha256:data.meta.pair_manifest_sha256,record,definition:data.meta.definition,qualifications:data.meta.qualifications,operational_guards:data.meta.guards};}
  function mount({data=null,dataUrl=null,readState,parent,breaks=[],diagnostic=''}){
    if(!parent)throw Error('Missing table view');
    const panel=document.createElement('details');panel.id='compositionPanel';panel.className='cmp-panel';
    panel.innerHTML='<summary>'+(diagnostic?'Pool accounting · diagnostic':'What changed in the pool?')+'</summary><div class="cmp-body"><p class="cmp-intro">Compare the selected observation with its immediate predecessor, within the same source and eligibility view.</p>'+(diagnostic?'<p class="cmp-note cmp-diagnostic">'+diagnostic+'</p>':'')+'<label class="cmp-control">Compare<select id="compositionMetric" aria-label="Composition comparison statistic"></select></label><div id="compositionContent" aria-live="polite"></div><p class="cmp-caveat">These are equally weighted published champion-role estimates. Source sampling, player mix and measurement noise remain unresolved. This accounting does not identify balance-patch effects.</p><button id="compositionDownload" type="button">Download selected comparison</button></div>';
    parent.appendChild(panel);
    const select=panel.querySelector('select');for(const [key,label]of Object.entries(labels)){const o=document.createElement('option');o.value=key;o.textContent=label;select.appendChild(o);}
    const target=panel.querySelector('#compositionContent'),download=panel.querySelector('#compositionDownload');
    let current=null,loading=false,loadError=false;
    const escape=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
    function overlap(r){return `<p class="cmp-pool">Eligible pool <strong>${r.counts.n0} → ${r.counts.n1}</strong> · Shared <strong>${r.counts.shared}</strong> · Entered <strong>${r.counts.entering}</strong> · Left <strong>${r.counts.leaving}</strong><br>Shared at each endpoint: ${number(100*r.overlap.retained_fraction_t0)}% / ${number(100*r.overlap.retained_fraction_t1)}%</p>`;}
    function refresh(){
      if(!panel.open){current=null;download.hidden=true;return;}
      if(!data){download.hidden=true;target.innerHTML=loadError?'<p class="cmp-empty">The comparison data could not be loaded. Your original tables remain available.</p><button type="button" id="compositionRetry">Retry loading comparison</button>':'<p class="cmp-note">Loading this source’s comparison data…</p>';const retry=target.querySelector('#compositionRetry');if(retry)retry.onclick=load;else load();return;}
      const state=readState(),m=model(data,state,select.value,breaks);current=m.record||null;download.hidden=!current;
      if(m.kind==='first'||m.kind==='unsupported'){
        target.innerHTML=`<p class="cmp-empty">${escape(m.message)}</p>`;return;
      }
      const r=m.record;
      const policyName=root.AtlasReaderLabels?.policies?.[state.elig]||state.elig;
      let out=`<p class="cmp-dates"><strong>${escape(r.t0)} to ${escape(r.t1)}</strong> · ${roleNames[state.role]} · ${escape(policyName)}</p>`;
      if(m.kind!=='ready'){
        out+=`<p class="cmp-empty"><strong>${m.kind==='blocked'?'Comparison unavailable':'Limited overlap'}</strong><br>${escape(m.message)}</p>`;
        if(m.kind==='conditional')out+=overlap(r)+'<p class="cmp-note">Values are retained in the comparison download. Change values are withheld here because the overlap/display guard was not met. These guards are operational choices, not precision thresholds.</p>';
        target.innerHTML=out;return;
      }
      const v=m.values;
      const endpointUnit=m.endpointUnit==='%'?'%':' pp';
      out+=`<p class="cmp-endpoints">${escape(m.label)}: <strong>${number(v[4])}${endpointUnit}</strong> to <strong>${number(v[5])}${endpointUnit}</strong></p>`;
      out+='<div class="cmp-cards">'+['Total change','Shared-champion set','Entries to eligible pool','Exits from eligible pool'].map((label,i)=>`<div class="cmp-card ${i===0?'cmp-total':''}"><span>${label}</span><strong>${number(v[i],true)}<small> pp</small></strong></div>`).join('')+'</div>';
      out+='<p class="cmp-note">Total = shared-set change + entry contribution + exit contribution. Inclusion contrasts use the shared pool as their reference; they are not causal effects. Values are rounded independently.</p>';
      out+=overlap(r);
      out+=`<p class="cmp-note">Among the shared entries, mean absolute WR movement was ${number(r.paired.mean_absolute_pp)} pp. This describes individual movement even when distribution spread barely changes; it remains uncorrected for source noise.</p>`;
      out+='<details class="cmp-bucket-details"><summary>Endpoint win-rate buckets</summary><p class="cmp-note">Counts and shares use each endpoint’s own eligible pool. The 54–55% bucket includes exactly 55%; all other internal upper bounds are excluded.</p><table class="cmp-buckets"><thead><tr><th>WR range</th><th>Earlier</th><th>Later</th><th>Share change</th></tr></thead><tbody>';
      for(let i=9;i>=0;i--){const x=r.bucket_counts.e0[i],y=r.bucket_counts.e1[i],p0=100*x/r.counts.n0,p1=100*y/r.counts.n1;out+=`<tr><th scope="row">${buckets[i]}</th><td>${x}<span>${number(p0)}%</span></td><td>${y}<span>${number(p1)}%</span></td><td>${number(p1-p0,true)} pp</td></tr>`;}
      out+='</tbody></table></details><p class="cmp-note">“Entered” and “left” refer to eligibility or source listing, not confirmed releases or historical role adoption. Adjacent-pair components must not be summed into an era result.</p>';
      target.innerHTML=out;
    }
    async function load(){if(data||loading)return;loading=true;loadError=false;target.innerHTML='<p class="cmp-note">Loading this source’s comparison data…</p>';try{const response=await fetch(dataUrl);if(!response.ok)throw Error('Comparison data unavailable');const value=await response.json();if(value.meta?.schema!=='NEW25_COMPOSITION_DISPLAY_V1_26')throw Error('Unsupported comparison data');data=value;}catch(_){loadError=true;}finally{loading=false;refresh();}}
    panel.addEventListener('toggle',()=>{if(panel.open)refresh()});
    select.addEventListener('change',refresh);
    download.addEventListener('click',()=>{if(!current)return;const object=downloadObject(data,readState(),select.value,current);const url=URL.createObjectURL(new Blob([JSON.stringify(object,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='NEW25_comparison_'+current.t1+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    refresh();return {refresh,panel};
  }
  const api={model,mount,number,bucketKeys,downloadObject};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AtlasComposition=api;
})(typeof window!=='undefined'?window:globalThis);
