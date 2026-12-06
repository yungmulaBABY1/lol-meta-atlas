// v1.45 presentation checks: charts drawn at displayed width, one History chart at a time,
// short chart keys. Static source checks only; statistics are not touched by this release.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const chapters = ['assets/chapter-long.mjs', 'assets/chapter-championgg.mjs'].map(path => [path, read(path)]);

test('charts are drawn at their displayed width and publish their plot box', () => {
  for (const [path, source] of chapters) {
    assert.match(source, /function frameW\(id\)/, path);
    assert.doesNotMatch(source, /function lineChart\(target,valueFn,unit\)\{let W=1100/, path + ': line chart width is fixed');
    for (const id of ['bucketMap', 'taxonomyMap', 'cleanClassLines', 'overview']) assert.ok(source.includes(`frameW('${id}')`), `${path}: ${id}`);
    assert.equal((source.match(/data-plot=/g) || []).length, 4, path + ': plot boxes');
    assert.match(source, /window\.atlasRefit=/, path);
    assert.match(source, /function endLabels\(/, path);
  }
  const design = read('assets/reader-design.mjs');
  assert.match(design, /svg\.dataset\.plot/);
  assert.match(read('assets/theme.css'), /svg\.fit\{min-width:0!important/);
});

test('History shows one chart at a time and long notes keep a visible first sentence', () => {
  const design = read('assets/reader-design.mjs');
  for (const id of ['tailTrend', 'bucketTrend', 'bucketMap']) assert.ok(design.includes(`'${id}'`), id);
  assert.match(design, /history-switch/);
  assert.match(design, /searchParams\.set\('chart', key\)/);
  assert.match(design, /About this chart/);
  // The break key still says, in the always-visible line, that bands are not gameplay events.
  assert.match(design, /Shaded bands B1–B4 are changes in the source’s structure, not gameplay events\. Lines are split at each band\./);
});

test('asset versions are bumped together', () => {
  for (const page of ['index.html', 'championgg.html']) {
    const html = read(page);
    assert.match(html, /theme\.css\?v=1\.(4[5-9]|[5-9]\d)/, page);
    assert.doesNotMatch(html, /\?v=1\.44/, page);
  }
  for (const [path, source] of chapters) assert.match(source, /reader-design\.mjs\?v=1\.(4[5-9]|[5-9]\d)/, path);
});
