// v1.46 presentation checks: shared caveats stated once, compact Chronology, Audit reordered.
// Inline data models are unchanged; only rendering code and static prose move.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('milestone and era caveats appear once per page, not on every card', () => {
  const milestones = read('milestones.html');
  assert.doesNotMatch(milestones, /<p class="muted">Gameplay activation: unresolved\. No effect estimate\.<\/p>/);
  assert.doesNotMatch(milestones, /Era onset\/end: unverified/);
  assert.match(milestones, /the gameplay activation date is unresolved and no effect is estimated/);
  assert.match(milestones, /no measured dominance or effect is claimed/);
  assert.match(milestones, /Applies to every account below/);
  const era = milestones.slice(milestones.indexOf('<section id="evidence"'), milestones.indexOf('</section>', milestones.indexOf('<section id="evidence"')));
  assert.ok(era.length > 1000, 'era evidence folded into milestones');
  assert.equal(era.split('Purposive exposed pilot; not a census of metas.').length - 1, 1);
  assert.match(era, /Retained account dates are not era start or end dates\./);
});

test('milestones inline data models keep their manifest hashes', () => {
  const html = read('milestones.html');
  const manifest = JSON.parse(read('RELEASE_MANIFEST.json'));
  for (const model of manifest.preserved_inline_models.filter(m => m.path === 'milestones.html')) {
    const match = html.match(new RegExp(`<script id="${model.id}" type="application/json">([\\s\\S]*?)</script>`));
    assert.ok(match, model.id);
    assert.equal(createHash('sha256').update(match[1]).digest('hex'), model.sha256, model.id);
  }
});

test('chronology shows compact rows, 20 per page', () => {
  const catalog = read('assets/catalog.mjs');
  assert.match(catalog, /PER_PAGE=20/);
  assert.match(catalog, /class="catalog-row"/);
  assert.doesNotMatch(catalog, /state\.limit/);
  const page = read('chronology.html');
  assert.match(page, /id="catalogPager"/);
  assert.match(page, /catalog\.mjs\?v=1\.46/);
  assert.match(page, /Gameplay activation dates are unresolved unless a record states one\./);
});

test('audit page leads with the within-segment figure and folds reference text', () => {
  const methods = read('methods.html');
  const audit = methods.slice(methods.indexOf('<section id="panel-audit"'));
  assert.ok(audit.indexOf('<h3>Within-segment summaries</h3>') < audit.indexOf('<h3>Why early-versus-late'));
  assert.match(audit, /<summary>Metrics and units<\/summary>/);
  assert.match(audit, /<summary>Limits<\/summary>/);
  assert.doesNotMatch(audit, /<p>METRICS\n/);
  assert.match(audit, /reasons listed below/);
});
