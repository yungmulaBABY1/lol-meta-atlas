Meta Atlas — League of Legends history

Contains computed chart/table summaries and source/dimension metadata. No raw
provider database, per-champion performance row export, article body, private
research archive, Site identity or Git history is included.

All existing numerical values, source chapters, filters and missing slots are
preserved. Attribution and licence scope are in AGGREGATE_NOTICES.txt. This
reader is published at https://yungmulababy1.github.io/lol-meta-atlas/.

The opening view is Tables. Switch between Long history (2015–2025), Champion.gg
(2015–2017) and the documentary Timeline. Statistical chapters keep their native
observations, champion pools and qualifications. The documentary timeline has
earlier records; that does not extend the statistical panels back to 2010.

v1.43 marks the four detected long-history source breaks on every chart,
corrects the audit page, and tightens tables, chart heights and landmark labels;
see CHANGELOG.txt. Check break and audit safeguards with:
  node --test tests/source-breaks.test.mjs

v1.42 adds larger tables, Bottom 15 from the existing saved summaries, compact
chapter navigation and optional documentary landmarks on charts. Long-history
landmarks use the registered source date, including archive-capture dates;
Champion.gg landmarks use exact source patch labels. These are not verified
gameplay activation times, era boundaries or event-effect estimates.

Methods, source definitions, attribution and the retained 2015 documentary pilot
are available under Sources & methodology. The original statistical payloads,
four inline data models, eligibility rules and fixed ±2 pp table tint scale are
preserved. No raw provider databases or historical champion-performance rows
are distributed. No external runtime font or framework is required.

Check documentary coordinate and table safeguards with:
  node --test tests/documentary-guides.test.mjs

Serve the directory over HTTPS or localhost; module/data loading requires it.
Opening an individual HTML file directly is not supported. Preserve relative
paths and .nojekyll for a project-subdirectory host.
