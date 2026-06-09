# Firestore data model — India R&D Observatory

This document describes how the canonical `data.json` maps onto a Google
Cloud Firestore database, so the dashboard can move from a static file to a
live, updatable backend without changing its shape.

## Design goals
- **Extensible**: add new years, companies, programmes or whole new datasets
  without schema migrations. Firestore is schemaless per document; you just add
  documents.
- **Space-efficient**: sources are stored once in a `sources` collection and
  referenced by id everywhere else (no repeated citation text). Numeric series
  are stored as arrays inside a single document rather than one document per
  data point, which keeps reads (and cost) low.
- **Verifiable**: every datum keeps a `source` id that resolves to a full
  citation with a URL.
- **One-read dashboards**: the front-end needs the whole dataset at once, so the
  model favours a small number of "fat" documents over many tiny ones. The
  entire dataset is a handful of document reads.

## Collections

```
sources/{sourceId}              one doc per citation  (e.g. dst_glance_2022_23)
   title, publisher, year, url, type

datasets/{datasetId}            one doc per logical dataset
   meta            -> datasets/meta            (version, caveats, fx note)
   headline        -> datasets/headline        ({ items: [...] })
   national_gerd   -> datasets/national_gerd   ({ series: [...], target, world_share })
   composition     -> datasets/composition     ({ year, shares: [...], derived })
   agency_shares   -> datasets/agency_shares   ({ year, shares: [...] })
   country         -> datasets/country         ({ rows: [...], global_totals })
   corporate_gap   -> datasets/corporate_gap   ({ ... })
   global_corp     -> datasets/global_corp     ({ scoreboard_2025: {...} })
   innovation      -> datasets/innovation      ({ indicators: [...] })

programmes/{programmeId}         one doc per government programme
   name, agency, outlay_cr, period, type, focus[], status, category, source, note
```

### Why "fat documents" for datasets, but a collection for programmes?

- `datasets/*` are read together to paint the dashboard and rarely edited
  point-by-point — keep them as whole documents (a series is an array field).
  A Firestore document can hold up to 1 MiB; these are a few KiB each.
- `programmes` and `sources` grow over time and you'll want to add/edit them
  individually, so they're collections of small documents — natural to extend.

### Extending later (examples)
- **New GERD year**: append an object to `datasets/national_gerd.series`.
- **New company R&D row**: add to `datasets/corporate_gap.top_spenders_india.rows`
  (or promote `companies` to its own collection if it grows large — the seed
  script supports both).
- **New programme**: add a document to `programmes/`.
- **New whole dataset** (e.g. state-wise R&D, FDI in R&D): add a new
  `datasets/{newId}` document and a render block in `index.html`.

## Reading from the dashboard

`index.html` ships in JSON-file mode. To switch to Firestore, set the flags in
`firebase/firebase-config.js` and include the Firebase SDK — see
`firebase/README-firebase.md`. The loader reassembles the documents back into
the exact `data.json` shape the renderer already expects, so no rendering code
changes.

## Cost & security notes
- Reads are dominated by ~12 document reads per page load (well within the free
  tier for personal/research use).
- The dashboard is read-only for the public. Writes happen only from the seed
  script using a **service-account key on your machine** (Admin SDK bypasses
  rules) — never ship a service-account key to GitHub Pages.
- Public read of `sources`, `datasets`, `programmes` is enabled by
  `firestore.rules`; all client writes are denied.
