# India R&D Observatory

A visual-first, fully-sourced dashboard tracking research & development (R&D)
investment in India — public and private spending, the corporate R&D shortfall,
government programmes, and a comparison against global leaders. Every figure
links to its primary source, all assumptions are stated upfront, and the
underlying data is exportable for verification.

It is built to be **deployed on GitHub Pages as-is** and to **keep growing** —
the data lives in a clean, version-controlled file (and, optionally, a Firebase
Firestore database) designed to be extended without rework.

---

## What's in the box

```
index.html                 The dashboard (self-contained; Chart.js via CDN)
data.json                  The canonical database — every number, with sources
.nojekyll                  Tells GitHub Pages to serve files as-is
firebase/
  SCHEMA.md                How data.json maps to Firestore
  seed_firestore.mjs       Populate/refresh Firestore from data.json (Admin SDK)
  firestore-loader.js      OPTIONAL front-end loader for Firestore mode
  firebase-config.js       OPTIONAL public web config (template)
  firestore.rules          Public read, client writes denied
  README-firebase.md       Step-by-step Firebase setup
.gitignore                 Keeps the service-account key out of git
README.md                  This file
```

---

## The ten sections

1. **Overview** — the headline gap, on a calibrated R&D-intensity spectrum.
2. **National R&D** — GERD over time (₹ crore and % of GDP) vs the 2% target, with an auto-computed "what changed" badge.
3. **Who funds & performs** — government-vs-private split; the 12 science agencies.
4. **Global comparison** — R&D intensity, business share, researcher density.
5. **The corporate gap** — top R&D spenders, R&D vs sales/profit growth, and the global concentration of corporate R&D.
6. **Sectors & deep tech** — R&D intensity vs the global average by sector, and a deep-tech spotlight (aerospace & defence, software/semiconductors, pharma).
7. **India as an R&D hub** — MNC R&D performed inside India vs domestic corporate R&D, and who patents in India.
8. **Government programmes** — ANRF, the ₹1 lakh crore RDI scheme, quantum and semiconductor missions, by scale and instrument type.
9. **Innovation output** — GII rank, IP filings, human capital.
10. **Sources & method** — every citation, the assumptions, and the export buttons.

Every chart carries a short **key-takeaway** line (editable in `data.json` under `meta.takeaways`).

Each chart uses a consistent visual code: **India = amber**, **global comparators
= teal/slate**, **the investment gap = coral**.

---

## Deploy to GitHub Pages

1. Create a new GitHub repository and add these files at its root
   (`index.html`, `data.json`, `.nojekyll`, the `firebase/` folder, this README).
2. Commit and push.
3. In the repo: **Settings -> Pages**. Under "Build and deployment", set
   **Source = Deploy from a branch**, branch = `main` (or `master`), folder = `/ (root)`.
4. Wait ~1 minute. Your dashboard is live at
   `https://<your-username>.github.io/<repo-name>/`.

That's the whole deployment. No build step, no server. The dashboard fetches
`data.json` from the same folder.

### Previewing locally

Because browsers block `fetch()` on `file://` pages, don't double-click
`index.html`. Instead, from the project folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

---

## Updating the data (the normal workflow)

All data lives in **`data.json`**. To update a figure or add a new one:

1. Edit `data.json`.
2. Keep the `source` id on every datum pointing to an entry in the `sources`
   object (add a new source there if needed — define each source once).
3. Bump `meta.data_version` and `meta.last_updated`.
4. Commit and push. GitHub Pages redeploys automatically.

Because `data.json` is version-controlled, **every update is a dated git commit**
— a built-in, permanent history of how the picture changed. This is the
"for posterity" property, for free.

### How the data model stays extensible & small

- **Sources are stored once** and referenced by id everywhere, so citations
  aren't duplicated across hundreds of data points.
- **Time series are arrays** inside their dataset (e.g.
  `national_gerd.series`) — add a year by appending one object.
- **New rows** (a company, a programme, a country) are just new array entries.
- **A whole new dataset** (say, state-wise R&D) is a new top-level key in
  `data.json` plus a render block in `index.html`.

### Adding a brand-new chart

1. Add the data under a clear key in `data.json`.
2. In `index.html`, add a `<canvas>` inside a `.panel`, then a `CHARTS.push(new
   Chart(...))` block in `buildCharts()` using the existing colour constants
   (`C.india`, `C.global`, ...).
3. Add a source link via `srcLink('your_source_id')`.

---

## Exporting & verifying

Section 07 has buttons to download:

- **Full dataset (JSON)** — the entire database.
- **Country comparison (CSV)**, **National GERD (CSV)**, **Corporate R&D
  intensity (CSV)**, **Programmes (CSV)** — flat tables with a `source_url`
  column on every row.

Every chart caption and the full source table link to the primary source so any
reader can check the numbers.

---

## Optional: a live Firebase backend

The dashboard ships reading `data.json`, which is the simplest, free,
version-controlled option and works perfectly on GitHub Pages. If you want a
**dynamic, queryable backend** instead (e.g. to update data without a git push,
or to build write tooling later), the project includes a complete Firebase
Firestore path: schema, a seed/refresh script, a front-end loader, and security
rules.

See **`firebase/README-firebase.md`** for the step-by-step. In short:

```bash
# one-time
npm install firebase-admin
# put your service-account key at firebase/service-account.json (gitignored)

# seed or refresh the database from data.json (idempotent — re-run any time)
node firebase/seed_firestore.mjs --dry-run   # preview
node firebase/seed_firestore.mjs             # write
```

Then add three tags to `index.html` to switch the dashboard to Firestore mode
(detailed in the Firebase README). Switching backends needs **no change** to the
rendering code — the loader hands the dashboard the same data shape.

> A note on the trade-off: for a sourced research archive meant to last,
> `data.json` in git is arguably the stronger choice — it's free, every change is
> a signed dated commit, and the data file *is* the export. Firestore adds a live
> backend and querying at the cost of a dependency and a (free-tier) Google
> project. Both are supported; `data.json` remains the single source of truth that
> seeds Firestore, so you never lose the version-controlled copy.

---

## Sources

The dashboard draws only on primary and reputable secondary sources — Indian
government (DST/NSTMIS R&D Statistics, PIB, Economic Survey, ANRF, ISM),
international organisations (OECD MSTI, UNESCO Institute for Statistics, WIPO,
EU JRC Industrial R&D Scoreboard, US NSF NCSES), and named civil-society /
analytical work (the **CTIER Handbook on Technology and Innovation in India 2025**,
CareEdge, Business Standard's BS1000 analysis, Naushad Forbes' benchmarking). Wikipedia and exam-prep sites are deliberately excluded. The full,
linked list is in `data.json` under `sources` and rendered in section 07.

## Assumptions & caveats

Stated in full in section 07 and in `data.json` (`meta.important_caveats`).
The most important ones:

- India's official GERD series lags by years; the latest firm figure is
  **2020-21 (0.64% of GDP)**. Comparator countries are **2022-23**. The gap is
  structural and stable over two decades, but the years differ and are labelled.
- Company R&D-intensity figures reflect specific reference years (mostly FY2021
  and FY2023-25) and are labelled per row.
- Programme outlays are **total approved corpus over a multi-year period**, not
  annual spend. Semiconductor (₹76,000 cr) and PLI figures are largely
  **manufacturing incentives**, not GERD-style R&D — flagged on each card.
- Researcher density for India (~260/million) is an approximate UNESCO/World
  Bank/DST figure and varies slightly by source and year.
- Currency: rupee↔USD uses an indicative ₹83 = $1 where conversion is needed;
  ratios (R&D as % of GDP/sales/profit) are currency-neutral. 1 crore = 10
  million; 1 lakh crore = ₹1 trillion.

## License & disclaimer

This is an independent, open compilation of public data for analysis and
education. It is not affiliated with the Government of India or any listed
source. Figures are reproduced with attribution; verify against the linked
primary source before citing.
