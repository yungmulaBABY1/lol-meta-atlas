/* Versioned presentation state only. No statistics or population definitions. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasViewState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const member = (value, choices, fallback) => choices.includes(value) ? value : fallback;
  const integer = (value, lo, hi, fallback) => Number.isInteger(value) && value >= lo && value <= hi ? value : fallback;
  const text = (value, max, fallback = '') => typeof value === 'string' && value.length <= max ? value : fallback;
  const docDefaults = {filter:'all',search:'',includeInferred:false,guides:false,scope:'source',selected:null};

  function normalize(input, schema, defaults) {
    const s = {...clone(defaults.state), ...input.state};
    s.idx = integer(s.idx, 0, schema.keys.length - 1, defaults.state.idx);
    s.start = integer(s.start, 0, schema.keys.length - 4, defaults.state.start);
    s.end = integer(s.end, s.start + 3, schema.keys.length - 1, schema.keys.length - 1);
    s.idx = Math.max(s.start, Math.min(s.end, s.idx));
    s.role = member(s.role, schema.roles, defaults.state.role);
    s.elig = member(s.elig, schema.policies, defaults.state.elig);
    s.unit = member(s.unit, ['count','share'], 'count');
    s.mode = member(s.mode, ['fixed','quantile'], 'fixed');
    s.tail = member(s.tail, schema.metrics, defaults.state.tail);
    s.bucket = integer(s.bucket, 0, schema.bucketMax===13?13:9, defaults.state.bucket);
    s.level = member(s.level, ['class','subclass'], 'class');
    const labels = schema.groups[s.level];
    s.groups = Array.isArray(s.groups) ? [...new Set(s.groups.filter(g => labels.includes(g)))] : [];
    if (!s.groups.length) s.groups = defaults.state.groups.filter(g => labels.includes(g));
    if (!s.groups.length) s.groups = labels.slice(0, 1);
    s.classDisplay = member(s.classDisplay, ['lines','heatmap'], 'lines');
    s.lines = member(s.lines, ['all', ...schema.roles], 'all');
    s.classOverview = s.classOverview === true;
    s.cell = s.cell && schema.roles.includes(s.cell.role) && s.groups.includes(s.cell.label)
      ? {role:s.cell.role, label:s.cell.label} : null;
    const d = {...docDefaults, ...input.documentary};
    const documentary = {
      filter:member(d.filter,['all','own','inferred','shared','undated'],'all'),
      search:text(d.search,256),
      includeInferred:schema.chapter === 'long' && d.includeInferred === true,
      guides:d.guides === true,
      scope:member(d.scope,['source','all'],'source'),
      selected:d.selected === null ? null : text(d.selected,256,null)
    };
    if(schema.popularity){
      const p=s.popularity||{},level=member(p.level,['class','subclass'],'class'),labels=schema.popularity.labels[level];
      const groups=Array.isArray(p.groups)?[...new Set(p.groups.filter(x=>labels.includes(x)))]:[];
      s.popularity={policy:member(p.policy,['PUBLISHED_COUNT_POOL','PRIMARY_QC','QC_N_GE_1000','QC_N_GE_2500'],'PUBLISHED_COUNT_POOL'),level,groups:groups.length?groups:(level==='class'?['Fighter','Mage','Tank']:['Juggernaut','Assassin','Enchanter'])};
    }else delete s.popularity;
    return {state:s,view:member(input.view,schema.popularity?['tables','history','classes','popularity','events']:['tables','history','classes','events'],'tables'),documentary};
  }

  function decode(hash, schema, defaults) {
    const p = new URLSearchParams(hash.replace(/^#/,''));
    const state = clone(defaults.state);
    const key = schema.chapter === 'long' ? 'date' : 'patch';
    if (schema.keys.includes(p.get(key))) state.idx = schema.keys.indexOf(p.get(key));
    if (schema.keys.includes(p.get('from'))) state.start = schema.keys.indexOf(p.get('from'));
    if (schema.keys.includes(p.get('to'))) state.end = schema.keys.indexOf(p.get('to'));
    state.role = member(p.get('role'),schema.roles,state.role);
    state.elig = member(p.get('elig'),schema.policies,state.elig);
    let settings = {}, warning = '';
    if (p.has('sv')) {
      if (p.get('sv') !== '1' || p.get('chapter') !== schema.chapter) {
        warning = 'Saved chart settings use an unsupported version or source; chart defaults were used.';
      } else {
        try {
          const raw = p.get('settings') || '{}';
          if (raw.length > 12000) throw Error('Saved settings too long');
          settings = JSON.parse(raw);
          if (!settings || Array.isArray(settings) || typeof settings !== 'object') throw Error('Invalid settings');
        } catch (_) {
          settings = {};
          warning = 'Saved chart settings could not be read; chart defaults were used.';
        }
      }
    }
    // Explicit field selection prevents arbitrary URL objects from changing application state.
    for (const field of ['unit','mode','tail','bucket','level','groups','classDisplay','classOverview','cell','popularity','lines']) {
      if (Object.prototype.hasOwnProperty.call(settings,field)) state[field] = settings[field];
    }
    const result = normalize({state,view:p.get('view'),documentary:settings.documentary},schema,defaults);
    return {...result,warning};
  }

  function snapshot(input, schema, defaults) {
    const v = normalize(input,schema,defaults), s = v.state;
    return {version:1,chapter:schema.chapter,observation:schema.keys[s.idx],
      from:schema.keys[s.start],to:schema.keys[s.end],role:s.role,eligibility:s.elig,view:v.view,
      settings:{unit:s.unit,mode:s.mode,tail:s.tail,bucket:s.bucket,level:s.level,groups:s.groups,
        classDisplay:s.classDisplay,classOverview:s.classOverview,cell:s.cell,lines:s.lines,documentary:v.documentary,...(schema.popularity?{popularity:s.popularity}:{})}};
  }

  function encode(input, schema, defaults) {
    const v = snapshot(input,schema,defaults), p = new URLSearchParams();
    p.set('sv','1');p.set('chapter',v.chapter);
    p.set(schema.chapter === 'long' ? 'date' : 'patch',v.observation);
    for (const [k,value] of Object.entries({role:v.role,from:v.from,to:v.to,view:v.view,elig:v.eligibility})) p.set(k,value);
    p.set('settings',JSON.stringify(v.settings));
    return '#' + p.toString();
  }
  return {decode,encode,snapshot,normalize};
});
