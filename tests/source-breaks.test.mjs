import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import composition from '../assets/composition.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const base = JSON.parse(read('assets/data/long-base.json')).meta;

test('source breaks sit between adjacent observations and segments tile the chapter', () => {
  const P = base.patches;
  for (const b of [...base.source_breaks, ...base.source_soft_marks]) {
    const i = P.indexOf(b.after);
    assert.ok(i > 0, b.id); assert.equal(P[i - 1], b.before, b.id);
  }
  const s = base.source_segments;
  assert.equal(s[0].first, P[0]); assert.equal(s.at(-1).last, P.at(-1));
  for (let k = 1; k < s.length; k++) assert.equal(P.indexOf(s[k].first), P.indexOf(s[k - 1].last) + 1);
  assert.deepEqual(base.source_breaks.map(b => b.id), ['B1', 'B2', 'B3', 'B4']);
});

test('long chapter splits lines at breaks but not at soft marks', () => {
  const code = read('assets/chapter-long.mjs');
  assert.match(code, /for\(const b of SOURCE_BREAKS\)boundaries\.add\(b\.i\)/);
  assert.doesNotMatch(code, /SOFT_MARKS[^;]*boundaries\.add/);
});

test('comparison pairs that cross a source break are withheld', () => {
  const data = JSON.parse(read('assets/composition-long.json'));
  const breaks = base.source_breaks;
  let crossing = 0;
  for (const [key, record] of Object.entries(data.records)) {
    const [elig, role, date] = key.split('|');
    if (!breaks.some(b => record.t0 <= b.before && record.t1 >= b.after)) continue;
    crossing++;
    const m = composition.model(data, {idx: data.meta.slots.indexOf(date), role, elig, bucket: 4}, 'iqr', breaks);
    assert.equal(m.kind, 'blocked', key);
  }
  assert.ok(crossing > 0);
});

test('audit page no longer states the cross-period headline', () => {
  const audit = read('methods.html') + read('audit.html');
  for (const phrase of ['supports the visual impression', 'lower in every position', 'in all 150']) assert.ok(!audit.includes(phrase), phrase);
});

test('Champion.gg metadata no longer describes a private prototype', () => {
  const scope = JSON.parse(read('assets/data/championgg-base.json')).meta.scope;
  assert.doesNotMatch(scope, /Private presentation prototype|No public hosting/);
});

test('segment summaries come from the frozen config and never pair across a break', () => {
  const cfg = JSON.parse(read('analysis/segment_summaries_config_v1.json'));
  const out = JSON.parse(read('assets/data/segment-summaries.json'));
  assert.equal(cfg.status, 'FROZEN_BEFORE_COMPUTATION');
  assert.equal(out.config_id, cfg.config_id);
  for (const r of out.records) {
    const seg = base.source_segments.find(s => s.id === r.segment);
    assert.ok(r.first >= seg.first && r.last <= seg.last, `${r.segment} ${r.first}-${r.last}`);
  }
});

test('Dynamic Queue context record is dated, sourced and not a break', () => {
  const items = JSON.parse(read('assets/landmarks-data.json')).items;
  const dq = items.find(i => i.id === 'CTX_2016_DYNAMIC_QUEUE');
  assert.ok(dq && dq.context_band.start < dq.context_band.end && dq.context_band.end <= dq.context_band.tail_end);
  assert.ok(dq.sources.length >= 3);
  assert.ok(!base.source_breaks.some(b => b.before >= dq.context_band.start && b.after <= dq.context_band.tail_end));
});
