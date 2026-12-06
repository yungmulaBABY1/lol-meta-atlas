/* Presentation and documentary guides only. Statistical payloads are read-only. */
const NS = 'http://www.w3.org/2000/svg';
const day = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? Date.parse(value + 'T00:00:00Z') : NaN;

export function documentaryPosition(item, context, axis = 'calendar') {
  if (item.kind !== 'system' || item.status !== 'DOCUMENTED_CHANGE') return null;
  const {source, keys, from, to} = context;
  if (to <= from) return null;
  if (source === 'championgg') {
    const index = item.patch_keys.map(key => keys.indexOf(key)).find(i => i >= from && i <= to);
    return index === undefined ? null : (index - from) / (to - from);
  }
  const value = day(item.anchor), first = day(keys[from]), last = day(keys[to]);
  if (!Number.isFinite(value) || value < first || value > last) return null;
  if (axis === 'calendar') return (value - first) / (last - first);
  // Heatmaps use equally spaced observation slots. Interpolate the documentary
  // day between the surrounding slots; never snap it to a gameplay observation.
  const upper = keys.findIndex((key, i) => i >= from && i <= to && day(key) >= value);
  if (upper < 0) return null;
  if (day(keys[upper]) === value) return (upper - from) / (to - from);
  const lower = upper - 1;
  return (lower - from + (value - day(keys[lower])) / (day(keys[upper]) - day(keys[lower]))) / (to - from);
}

export function markerDescription(item, source) {
  const title = item.display_title || item.title;
  return `${title}\n${source === 'championgg' ? 'Exact native patch label. ' : ''}${item.date_label}\nDocumentary context; gameplay activation and statistical effects are not established.`;
}

function svgElement(tag, attributes, text) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes || {})) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

export async function mountReaderDesign({readContext}) {
  const context = readContext(), source = context.source;
  document.body.classList.add('atlas-reader');
  const shell = document.querySelector('.shell'), header = shell.querySelector('header');
  const footer = shell.querySelector('footer'), oldSource = header.querySelector('.source-navigation');
  const sourceSelect = document.getElementById('chapterSource');
  const sources = document.createElement('nav');
  sources.className = 'atlas-source-switch'; sources.setAttribute('aria-label', 'Atlas chapters');
  for (const [key, label, years, file] of [
    ['long', 'Long history', '2015–2025', 'index.html'],
    ['championgg', 'Champion.gg', '2015–2017', 'championgg.html'],
    ['timeline', 'Timeline', '2010–2026', 'timeline.html']
  ]) {
    const link = document.createElement('a'); link.href = file; link.dataset.chapterLink = key;
    const name = document.createElement('span'); name.textContent = label;
    const dates = document.createElement('small'); dates.textContent = years;
    link.append(name, dates); if (key === source) link.setAttribute('aria-current', 'page');
    sources.append(link);
  }
  oldSource.replaceWith(sources); sourceSelect.hidden = true; header.append(sourceSelect);
  header.querySelector('.status')?.remove();
  header.querySelector('.deck').textContent = 'Explore champion win rates, class trends and reported popularity through time.';
  const scope = document.createElement('p'); scope.className = 'atlas-scope';
  scope.textContent = source === 'long'
    ? 'Listed-role estimates · game counts unavailable.'
    : 'Platinum–Challenger · four-region intent.';
  sources.after(scope);

  const methodology = document.createElement('details'); methodology.className = 'atlas-methodology';
  methodology.id = 'sources-methodology';
  methodology.innerHTML = '<summary>Sources & methodology</summary><div class="atlas-methodology-body"><p>Each source has its own population, champion pool and time windows. Missing values are not zero. Documentary dates do not establish effects or era boundaries.</p><nav class="reader-support-links" aria-label="Source documentation"><a href="methods.html">Source definitions</a><a href="methods.html#eligibility">Champion-pool rules</a><a href="methods.html#audit">Spread and movement limits</a><a href="methods.html#attribution">Attribution & licences</a><a href="milestones.html?view=evidence">Historical evidence</a><a href="chronology.html">Full source catalog</a></nav></div>';
  footer.prepend(methodology);
  const methodBody = methodology.querySelector('.atlas-methodology-body');
  methodBody.append(document.getElementById('chapterScope'));
  const methodsButton = document.getElementById('methodButton');
  methodsButton.textContent = 'Inspect this source'; methodBody.append(methodsButton);
  const legacyEvents = document.querySelector('[data-reader-view="events"]');
  legacyEvents.textContent = '2015 documentary pilot'; methodBody.append(legacyEvents);
  const legacyRail = document.querySelector('.doc-history-rail');
  if (legacyRail) methodBody.append(legacyRail);
  const oldAppendix = shell.querySelector('.source-appendix');
  if (oldAppendix) methodBody.append(oldAppendix);
  const legacyLandmarks = document.getElementById('eraNavigator');
  if (legacyLandmarks) methodBody.append(legacyLandmarks.parentElement);
  // The historical 2015 Events links remain usable through this footer control.
  // Keep its original nodes/handlers so saved documentary selections still work.

  const quick = header.querySelector('.quick-starts');
  if (quick) {
    quick.className = 'atlas-jumps'; quick.setAttribute('aria-label', 'Jump to a landmark');
    quick.innerHTML = source === 'championgg'
      ? '<span>Jump to:</span><a href="championgg.html?landmark=M_V1_17_S_5_16#sv=1&chapter=championgg&role=top&from=5.10&to=5.24&view=history&elig=QC_N_GE_1000&patch=5.16">5.16 Juggernauts</a><a href="championgg.html?landmark=M_V1_17_S_5_22#sv=1&chapter=championgg&role=bottom&from=5.10&to=5.24&view=history&elig=QC_N_GE_1000&patch=5.22">5.22 Marksmen</a><a href="championgg.html?landmark=M_V1_17_S_6_9#sv=1&chapter=championgg&role=middle&from=6.2&to=6.21&view=history&elig=QC_N_GE_1000&patch=6.9">6.9 Mages</a><a href="championgg.html?landmark=M_V1_17_S_6_22#sv=1&chapter=championgg&role=middle&from=6.19&to=6.24&view=history&elig=QC_N_GE_1000&patch=6.22">6.22 Assassins</a>'
      : '<span>Jump to:</span><a href="championgg.html?landmark=M_V1_17_S_5_16#sv=1&chapter=championgg&role=top&from=5.10&to=5.24&view=history&elig=QC_N_GE_1000&patch=5.16">5.16 Juggernauts</a><a href="index.html?landmark=M_V1_17_S_7_22#sv=1&chapter=long&role=top&from=2017-01-14&to=2017-12-23&view=history&elig=PR_GE_1&date=2017-01-14">7.22 Runes</a><a href="index.html?landmark=M_V1_17_S_12_10#sv=1&chapter=long&role=top&from=2022-01-12&to=2022-12-17&view=history&elig=PR_GE_1&date=2022-05-26">12.10 Durability</a>';
    for (const link of quick.querySelectorAll('a')) { const url = new URL(link.href); url.searchParams.set('release','1.47'); link.href = url.pathname + url.search + url.hash; }
    sources.after(quick); quick.after(scope);
  }
  // All chart guides use the same setting; preserve it in the URL query without
  // changing the existing versioned statistical saved-view codec.
  const initialQuery = new URL(location.href).searchParams;
  let enabled = initialQuery.get('landmarks') === '1' || initialQuery.has('landmark');
  let landmarks = [], contexts = [], loadError = false;
  const toggles = [], notes = [];
  for (const view of ['history', 'classes', 'popularity']) {
    const panel = document.getElementById('reader-' + view); if (!panel) continue;
    const controls = document.createElement('div'); controls.className = 'landmark-controls';
    const label = document.createElement('label'), check = document.createElement('input');
    check.type = 'checkbox'; check.checked = enabled;
    check.id = 'show-landmarks-' + view;
    label.append(check, document.createTextNode('Show patch landmarks')); controls.append(label);
    const link = document.createElement('a'); link.href = 'timeline.html'; link.textContent = 'Explore the timeline'; controls.append(link);
    const note = document.createElement('p'); note.className = 'landmark-note'; note.hidden = !enabled;
    const list = document.createElement('div'); list.className = 'landmark-links'; list.hidden = !enabled;
    const heading = view === 'popularity' ? panel.querySelector('h2') : panel.querySelector('.section-heading');
    heading.after(controls); controls.after(note, list);
    check.onchange = () => {
      enabled = check.checked; const url = new URL(location.href);
      if (enabled) url.searchParams.set('landmarks', '1'); else url.searchParams.delete('landmarks');
      history.replaceState(null, '', url); refreshCharts();
    };
    toggles.push(check); notes.push({note, list});
  }
  mountCompactLayout();

  // v1.45 presentation: compact header, one History chart at a time, short chart keys.
  function mountCompactLayout() {
    // Chapter switch and the scope line share one row; the title sits beside them on wide screens.
    const row = document.createElement('div'); row.className = 'atlas-source-row';
    sources.before(row); row.append(sources, scope);
    header.classList.add('atlas-compact-header');
    // Landmark jumps live with the landmark controls instead of the page header.
    if (quick) {
      const hosts = [...document.querySelectorAll('.landmark-controls')];
      hosts.forEach((host, i) => {
        const jumps = i === 0 ? quick : quick.cloneNode(true);
        jumps.classList.add('landmark-jumps');
        host.querySelector('label').after(jumps);
      });
      if (!hosts.length) quick.remove();
    }
    // History: one chart at a time, chosen with a small switch.
    const historyView = document.getElementById('reader-history');
    const charts = [['tails', 'Top & bottom groups', 'tailTrend'], ['bucket', 'One bucket', 'bucketTrend'], ['map', 'All buckets', 'bucketMap']]
      .map(([key, label, id]) => [key, label, document.getElementById(id)?.closest('.panel')]).filter(item => item[2]);
    if (historyView && charts.length > 1) {
      const bar = document.createElement('div'); bar.className = 'segmented history-switch';
      bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'History chart');
      let chosen = initialQuery.get('chart'); if (!charts.some(item => item[0] === chosen)) chosen = 'tails';
      const apply = () => {
        for (const [key, , panel] of charts) panel.hidden = key !== chosen;
        window.atlasRefit?.();
        bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.historyChart === chosen)));
      };
      for (const [key, label] of charts) {
        const button = document.createElement('button'); button.type = 'button'; button.dataset.historyChart = key; button.textContent = label;
        button.onclick = () => {
          chosen = key; apply(); const url = new URL(location.href);
          if (key === 'tails') url.searchParams.delete('chart'); else url.searchParams.set('chart', key);
          history.replaceState(null, '', url);
        };
        bar.append(button);
      }
      charts[0][2].before(bar); apply();
    }
    // Source-break key: one visible line; the rest behind a toggle.
    const breakKey = document.querySelector('.source-break-key');
    if (breakKey) {
      const link = breakKey.querySelector('a');
      breakKey.innerHTML = '<span class="source-break-swatch" aria-hidden="true"></span>Shaded bands B1–B4 are changes in the source’s structure, not gameplay events. Lines are split at each band.';
      const about = document.createElement('details'); about.className = 'chart-about';
      about.innerHTML = '<summary>About the bands</summary><p>The bands come from a structural-break scan of the source’s coverage and formatting; their widths show the gap between the two observations on either side, not an exact date. Comparisons are not made across a band. Dotted K1–K2 marks are weaker candidates that do not split lines.</p>';
      if (link) about.querySelector('p').append(' ', link);
      breakKey.after(about);
    }
    // Long chart notes: first sentence stays visible, the rest moves behind "About this chart".
    const selectors = ['#reader-tables .twocol .note', '#reader-history .panel-body > p.caption', '#reader-classes .class-reading-note', '#reader-classes .panel-body > .note'];
    for (const note of document.querySelectorAll(selectors.join(','))) if (note.textContent.length > 120) aboutNote(note);
  }
  function aboutNote(note) {
    const key = document.createElement('p'); key.className = (note.className + ' chart-key').trim();
    const about = document.createElement('details'); about.className = 'chart-about';
    about.innerHTML = '<summary>About this chart</summary>';
    const body = document.createElement('div'); about.append(body);
    note.after(key, about); note.hidden = true; note.dataset.noteSource = 'true';
    const sync = () => {
      const text = note.textContent.trim(), match = text.match(/^([\s\S]+?[.!?])\s+([\s\S]+)$/);
      key.textContent = match ? match[1] : text;
      if (!match) { body.replaceChildren(); about.hidden = true; return; }
      about.hidden = false;
      // Keep any links or markup by cloning the note, then drop the leading sentence.
      const clone = note.cloneNode(true); clone.hidden = false; clone.removeAttribute('id'); clone.removeAttribute('data-note-source');
      clone.className = 'chart-about-body'; trimLeading(clone, match[1].length); body.replaceChildren(clone);
    };
    new MutationObserver(sync).observe(note, {childList: true, characterData: true, subtree: true}); sync();
  }
  function trimLeading(root, count) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let skip = count + (root.textContent.length - root.textContent.trimStart().length);
    for (let node = walker.nextNode(); node && skip > 0; node = walker.nextNode()) {
      const take = Math.min(skip, node.data.length); node.data = node.data.slice(take); skip -= take;
    }
    root.normalize();
    const lead = document.createTreeWalker(root, NodeFilter.SHOW_TEXT).nextNode(); if (lead) lead.data = lead.data.trimStart();
  }
  const geometry = [
    ['tailTrend', 'trend'], ['bucketTrend', 'trend'], ['bucketMap', 'bucket'],
    ['cleanClassLines', 'classes'], ['taxonomyMap', 'taxonomy'], ['popChart', 'popularity']
  ];
  // Population context bands (always on, long history only): documentary dates, not breaks or effects.
  function fractionOf(ms, c, axis) {
    const first = day(c.keys[c.from]), last = day(c.keys[c.to]);
    if (axis === 'calendar') return (ms - first) / (last - first);
    let upper = c.keys.findIndex((key, i) => i >= c.from && i <= c.to && day(key) >= ms);
    if (upper < 0) return 1; if (upper <= c.from) return 0;
    const lower = upper - 1;
    return (lower - c.from + (ms - day(c.keys[lower])) / (day(c.keys[upper]) - day(c.keys[lower]))) / (c.to - c.from);
  }
  function drawContextBands(svg, c, axis, x0, x1, y0, y1) {
    if (source !== 'long' || !contexts.length || c.to <= c.from) return;
    const first = day(c.keys[c.from]), last = day(c.keys[c.to]);
    const group = svgElement('g', {'data-context-bands': 'true', 'aria-label': 'Ranked queue context, not a source break or effect'});
    for (const item of contexts) {
      const b = item.context_band;
      for (const [from, to, cls] of [[b.start, b.end, 'context-band'], [b.end, b.tail_end, 'context-band tail']]) {
        const s = Math.max(day(from), first), e = Math.min(day(to), last); if (!(e > s)) continue;
        const xa = x0 + fractionOf(s, c, axis) * (x1 - x0), xb = x0 + fractionOf(e, c, axis) * (x1 - x0);
        const tipText = `${item.display_title}\n${cls === 'context-band' ? b.start_note : b.end_note}\nPopulation context from documentary sources; the long history mixes Normal and Ranked and reports no queue shares. Not a source break; lines are not split.`;
        const g = svgElement('g', {class: cls, 'data-tip': tipText}); g.append(svgElement('title', {}, tipText), svgElement('rect', {x: xa, y: y0, width: Math.max(1, xb - xa), height: y1 - y0}));
        if (cls === 'context-band' && xb - xa > 70) g.append(svgElement('text', {x: xa + 6, y: y1 - 24}, 'Dynamic Queue (ranked)'));
        group.append(g);
      }
    }
    svg.insertBefore(group, svg.querySelector('polyline, rect[tabindex], g[tabindex], circle') || null);
  }
  function refreshCharts() {
    const c = readContext();
    for (const check of toggles) check.checked = enabled;
    const visible = landmarks.filter(item => documentaryPosition(item, c, 'calendar') !== null);
    for (const {note, list} of notes) {
      note.hidden = list.hidden = !enabled; list.replaceChildren();
      note.textContent = loadError ? 'Landmark sources could not be loaded. The statistical charts are unchanged.'
        : !landmarks.length ? 'Loading documentary landmarks…'
        : !visible.length ? 'No reviewed system landmarks have a supported coordinate in this source window. This does not mean no gameplay changes occurred.'
        : source === 'long'
          ? 'Labels show patch numbers. Finely dotted lines are dated by an archive capture rather than a publication date; hover for the date basis. None are verified gameplay dates or causal tests. Heatmap positions interpolate between observation slots.'
          : 'Lines mark exact source patch labels. They do not certify gameplay activation, define era intervals or test effects.';
      if (enabled) for (const item of visible) {
        const a = document.createElement('a'); a.href = 'timeline.html?landmark=' + encodeURIComponent(item.id);
        a.textContent = item.display_title; a.title = markerDescription(item, source); list.append(a);
      }
    }
    for (const [id, kind] of geometry) {
      const svg = document.querySelector('#' + id + ' svg'); if (!svg) continue;
      svg.querySelectorAll('[data-landmark-guides],[data-context-bands]').forEach(node => node.remove());
      const box = svg.viewBox.baseVal, W = box.width, H = box.height;
      let x0, x1, y0, y1, axis = source === 'long' ? 'calendar' : 'slot';
      const n = c.to - c.from + 1;
      if (kind === 'trend') { x0 = source === 'long' ? 75 : 63 + (W - 88) / n / 2; x1 = source === 'long' ? W - 37 : W - 25 - (W - 88) / n / 2; y0 = 25; y1 = H - 49; }
      if (kind === 'classes') { x0 = 105; x1 = W - 38; y0 = 25; y1 = H - 35; }
      if (kind === 'bucket' || kind === 'taxonomy') { const L = kind === 'bucket' ? 112 : 162, step = (W - L - 20) / n; x0 = L + step / 2; x1 = W - 20 - step / 2; y0 = kind === 'bucket' ? 15 : 20; y1 = H - (kind === 'bucket' ? 40 : 38); axis = 'slot'; }
      if (kind === 'popularity') { x0 = 54; x1 = W - 16; y0 = 20; y1 = H - 48; }
      // v1.45: charts publish their own plot box (first/last slot x, top/bottom y).
      const plot = (svg.dataset.plot || '').split(' ').map(Number);
      if (plot.length === 4 && plot.every(Number.isFinite)) [x0, x1, y0, y1] = plot;
      drawContextBands(svg, c, axis, x0, x1, y0, y1);
      if (!enabled) continue;
      const group = svgElement('g', {'data-landmark-guides': 'true', 'aria-label': 'Documentary landmarks, not causal effects'});
      const occupied = [-Infinity, -Infinity, -Infinity];
      for (const item of visible) {
        const fraction = documentaryPosition(item, c, axis); if (fraction === null) continue;
        const x = x0 + fraction * (x1 - x0), description = markerDescription(item, source);
        const captureDated = source === 'long' && /capture/i.test(item.date_label);
        const a = svgElement('a', {href: 'timeline.html?landmark=' + encodeURIComponent(item.id), 'aria-label': description, 'data-tip': description, class: 'chart-landmark' + (captureDated ? ' capture-dated' : '')});
        a.append(svgElement('title', {}, description), svgElement('line', {x1: x, x2: x, y1: y0, y2: y1}), svgElement('circle', {cx: x, cy: y0 + 4, r: 4}));
        const lane = occupied.findIndex(last => x - last > 62);
        if (lane >= 0) {
          occupied[lane] = x;
          a.append(svgElement('text', {x: Math.min(x + 7, x1 - 48), y: y0 + 15 + lane * 17}, item.patch_keys[0] || ''));
        }
        group.append(a);
      }
      svg.append(group);
    }
    updateBadge(c);
  }
  const badge = document.createElement('span'); badge.className = 'landmark-badge'; badge.hidden = true;
  document.querySelector('.reader-heading .selected-date')?.after(badge);
  function updateBadge(c) {
    const key = c.keys[c.idx], previous = c.keys[c.idx - 1];
    const hits = !enabled ? [] : landmarks.filter(item => source === 'championgg'
      ? item.patch_keys.includes(key)
      : previous !== undefined && Number.isFinite(day(item.anchor)) && day(item.anchor) > day(previous) && day(item.anchor) <= day(key));
    badge.hidden = !hits.length;
    if (!hits.length) { badge.textContent = ''; badge.removeAttribute('title'); return; }
    badge.textContent = 'Documented landmark: ' + hits.map(item => item.display_title || item.title).join(' · ');
    badge.title = (source === 'championgg' ? 'Exact native patch label. ' : 'Landmark source date falls between the previous observation and this one. ')
      + 'Documentary context only; it does not establish when the change reached these games or any effect.';
  }
  function refresh() {
    const c = readContext();
    document.body.dataset.readerMode = c.view;
    const poolNote = document.getElementById('readerNote');
    // The selected pool already has a visible label. Keep hold/error/saved-view
    // notices beside the controls and the full source details in the footer.
    poolNote.hidden = !/held|missing|unsupported|could not|warning/i.test(poolNote.textContent);
    for (const a of sources.querySelectorAll('[data-chapter-link]')) {
      if (a.dataset.chapterLink === 'timeline') continue;
      const target = a.dataset.chapterLink, view = c.view === 'popularity' && target === 'long' ? 'tables' : c.view;
      a.href = (target === 'long' ? 'index.html' : 'championgg.html') + '?release=1.47' + (enabled ? '&landmarks=1' : '') + '#role=' + encodeURIComponent(c.role) + '&view=' + encodeURIComponent(view);
    }
    legacyEvents.setAttribute('aria-pressed', String(c.view === 'events'));
    if (c.view === 'events') methodology.open = true;
    window.atlasRefit?.();
    refreshCharts();
  }
  // Late-loading historical navigator is moved out of the opening flow as well.
  const landmarkHost = document.getElementById('readerLandmarkHost');
  if (landmarkHost) methodBody.append(landmarkHost);
  window.addEventListener('atlas:chart-rendered', refreshCharts);
  document.addEventListener('click', event => {
    if (event.target.closest('button[data-reader-view]')) queueMicrotask(refresh);
  });
  try {
    const response = await fetch('assets/landmarks-data.json'); if (!response.ok) throw Error('Landmarks unavailable');
    const registry = (await response.json()).items;
    landmarks = registry.filter(item => item.kind === 'system' && item.status === 'DOCUMENTED_CHANGE').sort((a,b) => a.anchor.localeCompare(b.anchor));
    contexts = registry.filter(item => item.record_kind === 'ranked_queue_format_change' && item.context_band);
  } catch { loadError = true; }
  refresh(); return {refresh, refreshCharts};
}
