"""Within-segment long-history summaries, exactly as fixed in analysis/segment_summaries_config_v1.json.
Run from the repository root:  python3 analysis/segment_summaries.py
Reads only saved aggregate payloads; verifies their hashes against the frozen config before computing."""
import csv, hashlib, json, statistics
from pathlib import Path

CFG_PATH = Path('analysis/segment_summaries_config_v1.json')
cfg = json.loads(CFG_PATH.read_text())
assert cfg['status'] == 'FROZEN_BEFORE_COMPUTATION'

# ---- input identity
for path, digest in cfg['inputs']['pool_payloads_sha256'].items():
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest() == digest, f'input changed: {path}'
base = json.loads(Path('assets/data/long-base.json').read_text())['meta']
seg_blob = json.dumps({'source_segments': base['source_segments'], 'source_breaks': base['source_breaks']}, separators=(',', ':'), sort_keys=True)
assert hashlib.sha256(seg_blob.encode()).hexdigest() == cfg['inputs']['long_base_segments_sha256'], 'segment metadata changed'

P, F = base['patches'], base['stat_fields']
SEG = base['source_segments']
seg_of = {}
for s in SEG:
    for i in range(P.index(s['first']), P.index(s['last']) + 1): seg_of[i] = s['id']
SUP = cfg['suppression']

def q(values, p):
    v = sorted(values); n = len(v)
    if n == 1: return v[0]
    h = (n - 1) * p; lo = int(h); return v[lo] + (h - lo) * (v[min(lo + 1, n - 1)] - v[lo])

def summary(values, minimum):
    values = [x for x in values if x is not None]
    if len(values) < minimum: return {'n': len(values), 'median': None, 'p25': None, 'p75': None, 'suppressed': True}
    return {'n': len(values), 'median': statistics.median(values), 'p25': q(values, .25), 'p75': q(values, .75), 'suppressed': False}

def row(stats, date, role):
    r = stats.get(date, {}).get(role)
    return dict(zip(F, r)) if r else None

def spread(r):
    return {'IQR': r['WR_IQR'], 'P90_minus_P10': r['WR_P90_minus_P10'],
            'tail_gap_10pct': None if r['top_10pct_mean_WR'] is None or r['bottom_10pct_mean_WR'] is None else r['top_10pct_mean_WR'] - r['bottom_10pct_mean_WR']}

def movement(a, b):
    Q = ['WR_q10', 'WR_q25', 'WR_median', 'WR_q75', 'WR_q90']
    if any(a[k] is None or b[k] is None for k in Q): return None
    return {'raw_quantile_movement': sum(abs(b[k] - a[k]) for k in Q) / 5,
            'centered_shape_movement': sum(abs((b[k] - b['WR_median']) - (a[k] - a['WR_median'])) for k in Q if k != 'WR_median') / 4,
            'median_location_movement': abs(b['WR_median'] - a['WR_median'])}

SPREAD = list(cfg['metrics']['spread']); MOVE = list(cfg['metrics']['movement'])
out = {'config_id': cfg['config_id'], 'config_sha256': hashlib.sha256(CFG_PATH.read_bytes()).hexdigest(),
       'segments': SEG, 'records': []}
for policy in cfg['policies']:
    stats = json.loads(Path(f'assets/data/long-pool-{policy}.json').read_text())['stats']
    for role in cfg['roles']:
        obs = {}  # index -> spread dict
        pairs = {}  # t1 index -> movement dict
        for i, date in enumerate(P):
            r = row(stats, date, role)
            if r: obs[i] = spread(r)
            if i > 0 and seg_of[i] == seg_of[i - 1]:
                r0 = row(stats, P[i - 1], role)
                if r and r0:
                    m = movement(r0, r)
                    if m: pairs[i] = m
        groups = [('segment', s['id'], None, [i for i in range(P.index(s['first']), P.index(s['last']) + 1)]) for s in SEG]
        for s in SEG:
            idx = list(range(P.index(s['first']), P.index(s['last']) + 1))
            for year in sorted({P[i][:4] for i in idx}):
                groups.append(('annual_within_segment', s['id'], year, [i for i in idx if P[i].startswith(year)]))
        for level, seg_id, year, idx in groups:
            mo, mp = (SUP['segment_min_observations'], SUP['segment_min_pairs']) if level == 'segment' else (SUP['annual_part_min_observations'], SUP['annual_part_min_pairs'])
            rec = {'policy': policy, 'role': role, 'level': level, 'segment': seg_id, 'year': year,
                   'first': P[idx[0]], 'last': P[idx[-1]]}
            for m in SPREAD: rec[m] = summary([obs[i][m] for i in idx if i in obs], mo)
            for m in MOVE: rec[m] = summary([pairs[i][m] for i in idx if i in pairs], mp)
            out['records'].append(rec)

Path('assets/data/segment-summaries.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
with open('analysis/segment_summaries.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['policy', 'role', 'level', 'segment', 'year', 'first', 'last', 'metric', 'n', 'median', 'p25', 'p75', 'suppressed'])
    for r in out['records']:
        for m in SPREAD + MOVE:
            s = r[m]; w.writerow([r['policy'], r['role'], r['level'], r['segment'], r['year'] or '', r['first'], r['last'], m, s['n'],
                                  '' if s['median'] is None else f"{s['median']:.4f}", '' if s['p25'] is None else f"{s['p25']:.4f}", '' if s['p75'] is None else f"{s['p75']:.4f}", s['suppressed']])

# ---- figure (display rule from the config: points + P25-P75 bars per segment; no connecting lines)
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
ROLE = {'top': 'TOP', 'jungle': 'JG', 'middle': 'MID', 'bottom': 'BOT', 'support': 'SUP'}
POL = [('PRIMARY_QC', 'Source checks · no popularity floor', '#5b8fb9', -0.12), ('PR_GE_1', 'Displayed pick rate ≥1%', '#c98a3a', 0.12)]
metrics = [('IQR', 'Within-observation spread: IQR (pp)'), ('centered_shape_movement', 'Between-observation shape movement (pp)')]
fig, axes = plt.subplots(len(metrics), 5, figsize=(14, 6.4), sharey='row')
seg_ids = [s['id'] for s in SEG]
for r_i, (metric, title) in enumerate(metrics):
    for c_i, role in enumerate(cfg['roles']):
        ax = axes[r_i][c_i]
        for policy, label, color, dx in POL:
            for k, sid in enumerate(seg_ids):
                rec = next(x for x in out['records'] if x['policy'] == policy and x['role'] == role and x['level'] == 'segment' and x['segment'] == sid)
                s = rec[metric]
                if s['suppressed']: continue
                ax.plot([k + dx, k + dx], [s['p25'], s['p75']], color=color, lw=2, alpha=.55, solid_capstyle='butt')
                ax.plot(k + dx, s['median'], 'o', color=color, ms=5, label=label if (k == 0 and r_i == 0 and c_i == 0) else None)
        for k in range(1, len(seg_ids)): ax.axvline(k - .5, color='#9aa7b1', lw=.8, ls=(0, (2, 3)))
        ax.set_xticks(range(len(seg_ids)), seg_ids); ax.set_xlim(-.6, len(seg_ids) - .4); ax.set_ylim(bottom=0)
        ax.spines[['top', 'right']].set_visible(False); ax.grid(axis='y', color='#e5e8eb', lw=.6)
        if r_i == 0: ax.set_title(ROLE[role], fontsize=11, fontweight='bold')
        if c_i == 0: ax.set_ylabel(title, fontsize=9)
for r_i, (metric, _) in enumerate(metrics):
    top = max(x[metric]['p75'] for x in out['records'] if x['level'] == 'segment' and x['policy'] in ('PRIMARY_QC', 'PR_GE_1') and not x[metric]['suppressed'])
    for ax in axes[r_i]: ax.set_ylim(0, top * 1.06)
fig.legend(loc='upper center', ncol=2, frameon=False, fontsize=9, bbox_to_anchor=(.5, 1.0))
fig.text(.5, .005, 'Each segment is summarised separately (median, bar = P25–P75 across observations or within-segment pairs). Segments are separated by detected source breaks and are not connected or compared. '
         'S1 2015-02-21–2018-02-21 · S2 2018-03-07–2018-11-23 · S3 2018-12-08–2020-11-11 · S4 2020-11-26–2023-07-08 · S5 2023-07-23–2025-11-29', ha='center', fontsize=7.5, wrap=True)
fig.tight_layout(rect=(0, .05, 1, .95))
fig.savefig('assets/segment_summaries.png', dpi=110)
print('records', len(out['records']), 'config', out['config_sha256'][:12])
