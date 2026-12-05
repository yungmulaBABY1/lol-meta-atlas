import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {documentaryPosition, markerDescription} from '../assets/reader-design.mjs';

const system = {kind:'system',status:'DOCUMENTED_CHANGE',patch_keys:['5.16'],anchor:'2015-08-19',display_title:'Juggernaut Update (5.16)',date_label:'First retained capture: 2015-08-19'};
const patches = {source:'championgg',keys:['5.14','5.15','5.16','5.17'],from:0,to:3};
const dates = {source:'long',keys:['2015-08-01','2015-08-11','2015-08-31','2015-09-10'],from:0,to:3};

test('native patch guides use the exact source label',()=>{
  assert.equal(documentaryPosition(system,patches),2/3);
  assert.equal(documentaryPosition({...system,patch_keys:['5.18']},patches),null);
  assert.equal(documentaryPosition(system,{...patches,from:0,to:1}),null);
});
test('calendar guides retain the documentary capture day',()=>{
  assert.equal(documentaryPosition(system,dates),18/40);
  assert.match(markerDescription(system,'long'),/First retained capture/);
  assert.match(markerDescription(system,'long'),/gameplay activation.*not established/);
});
test('equally spaced heatmaps interpolate dates without snapping to observations',()=>{
  assert.equal(documentaryPosition(system,dates,'slot'),(1+8/20)/3);
  assert.equal(documentaryPosition({...system,anchor:'2015-08-11'},dates,'slot'),1/3);
});
test('undated, outside-window, professional and provisional accounts get no date line',()=>{
  for (const record of [{...system,anchor:'2015'},{...system,anchor:'2014-01-01'},{...system,kind:'account',domain:'professional'},{...system,status:'PROVISIONAL'}]) {
    assert.equal(documentaryPosition(record,dates),null);
  }
});
test('axis endpoints are retained and one-slot windows are rejected',()=>{
  assert.equal(documentaryPosition({...system,anchor:dates.keys[0]},dates),0);
  assert.equal(documentaryPosition({...system,anchor:dates.keys[3]},dates),1);
  assert.equal(documentaryPosition(system,{...dates,to:0}),null);
});
test('both tables expose Bottom 15 once, using the already-saved summaries',()=>{
  for(const name of ['chapter-long.mjs','chapter-championgg.mjs']){
    const code=readFileSync(new URL('../assets/'+name,import.meta.url),'utf8');
    const fixed=code.match(/const FIXED=([\s\S]*?),QUANT=/)[1];
    assert.match(fixed,/\['Bottom 15','bottom_15_mean_WR',15\]/);
    assert.equal((code.match(/\['Bottom 15','bottom_15_mean_WR',15\]/g)||[]).length,1);
    assert.match(code,/extent=2/);
  }
});
test('saved Bottom 15 values already obey n ≥ 30 suppression',()=>{
  const fields=JSON.parse(readFileSync(new URL('../assets/data/long-base.json',import.meta.url))).meta.stat_fields;
  const index=fields.indexOf('bottom_15_mean_WR'); assert.ok(index>=0);
  for (const [filename, source] of [['long-pool-PR_GE_1.json','long'],['championgg-pool-QC_N_GE_1000.json','championgg']]) {
    const data=JSON.parse(readFileSync(new URL('../assets/data/'+filename,import.meta.url)));
    let small=0,displayed=0;
    for(const roles of Object.values(data.stats))for(const row of Object.values(roles)){
      if(!row)continue;
      const count=source==='long'?row[0]:row.n_champions, value=source==='long'?row[index]:row.bottom_15_mean_WR;
      if(count<30){assert.equal(value,null);small++;}else if(value!=null)displayed++;
    }
    assert.ok(small>0);assert.ok(displayed>0);
  }
});
