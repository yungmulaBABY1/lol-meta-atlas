// v1.47: one site navigation bar, Methods hub, Era evidence inside Milestones, old URLs redirect.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const pages = ['index.html', 'championgg.html', 'timeline.html', 'milestones.html', 'chronology.html', 'methods.html'];

test('every page carries the same site navigation', () => {
  const navs = pages.map(page => read(page).match(/<nav class="site-nav"[\s\S]*?<\/nav>/)?.[0].replace(/ aria-current="page"/g, ''));
  navs.forEach((nav, i) => assert.ok(nav, pages[i]));
  assert.equal(new Set(navs).size, 1);
  for (const page of pages) assert.equal((read(page).match(/aria-current="page"/g) || []).length >= 1, true, page);
});

test('Methods hub holds the four sections and old pages redirect to them', () => {
  const methods = read('methods.html');
  for (const id of ['methods', 'eligibility', 'audit', 'attribution']) assert.match(methods, new RegExp(`<section id="panel-${id}" class="hub-panel" data-hash="${id}">`), id);
  assert.match(methods, /id="source-segments"/);
  for (const [page, target] of [['eligibility.html', 'methods.html#eligibility'], ['audit.html', 'methods.html#audit'], ['attribution.html', 'methods.html#attribution']]) {
    const html = read(page);
    assert.match(html, new RegExp(`<meta http-equiv="refresh" content="0; url=${target}">`), page);
    assert.match(html, new RegExp(`location\\.replace\\('${target}'\\)`), page);
  }
  // Moved text keeps its wording.
  for (const phrase of ['This is an exploratory review, not a preregistration.', 'No blanket licence is assigned to this mixed bundle.', 'Any of these could produce the pattern.'])
    assert.ok(methods.includes(phrase), phrase);
});

test('Era evidence is a Milestones view and the old URL redirects with its anchor', () => {
  const milestones = read('milestones.html');
  assert.match(milestones, /<button data-view="evidence"/);
  assert.match(milestones, /<section id="evidence" aria-label="Evidence behind era accounts" hidden>/);
  for (const id of ['ERA_2015_JUGGERNAUT', 'ERA_2016_TANK_TOP', 'ERA_2017_ARDENT_WORLDS', 'ERA_2017_ARDENT_EARLY']) assert.match(milestones, new RegExp(`<article id="${id}">`));
  const old = read('era-evidence.html');
  assert.match(old, /location\.replace\('milestones\.html\?view=evidence'\+location\.hash\)/);
});

test('no live page links to a redirected page', () => {
  const sources = [...pages, 'assets/reader-design.mjs', 'assets/chapter-long.mjs', 'assets/chapter-championgg.mjs', 'assets/aggregate-notice.js'];
  for (const path of sources) for (const gone of ['eligibility.html', 'audit.html', 'attribution.html', 'era-evidence.html'])
    assert.ok(!read(path).includes(gone), `${path} links ${gone}`);
});
