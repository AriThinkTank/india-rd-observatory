/**
 * seed_firestore.mjs — populate (or update) Firestore from the canonical data.json
 *
 * This script is the ONLY thing that writes to the database. It runs on YOUR
 * machine with a service-account key (the Admin SDK bypasses security rules).
 * Re-run it any time data.json changes — it is idempotent (uses set/merge), so
 * existing documents are overwritten with the latest values and new ones added.
 *
 * Setup (one time):
 *   1. Create a Firebase project + Firestore (Native mode) at console.firebase.google.com
 *   2. Project settings -> Service accounts -> "Generate new private key"
 *      Save it as firebase/service-account.json   (DO NOT COMMIT — see .gitignore)
 *   3. npm install firebase-admin
 *
 * Run:
 *   node firebase/seed_firestore.mjs           # seed everything
 *   node firebase/seed_firestore.mjs --dry-run # print what would be written
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DRY = process.argv.includes('--dry-run');

const data = JSON.parse(readFileSync(join(ROOT, 'data.json'), 'utf8'));

let admin = null, db = null;
if (!DRY) {
  admin = (await import('firebase-admin')).default;
  const keyPath = join(__dirname, 'service-account.json');
  let cred;
  try {
    cred = JSON.parse(readFileSync(keyPath, 'utf8'));
  } catch {
    console.error('Missing firebase/service-account.json. See the setup steps at the top of this file.');
    process.exit(1);
  }
  admin.initializeApp({ credential: admin.credential.cert(cred) });
  db = admin.firestore();
}

/** Map the single data.json object to the document layout in SCHEMA.md. */
function planWrites(d) {
  const writes = [];

  // sources/{id}
  for (const [id, s] of Object.entries(d.sources)) {
    writes.push({ path: `sources/${id}`, data: s });
  }

  // datasets/{id}  — "fat" documents
  writes.push({ path: 'datasets/meta', data: d.meta });
  writes.push({ path: 'datasets/headline', data: { items: d.headline_indicators } });
  writes.push({ path: 'datasets/national_gerd', data: d.national_gerd });
  writes.push({ path: 'datasets/composition', data: d.gerd_composition });
  writes.push({ path: 'datasets/agency_shares', data: d.agency_shares });
  writes.push({ path: 'datasets/country', data: d.country_comparison });
  writes.push({ path: 'datasets/corporate_gap', data: d.corporate_gap });
  writes.push({ path: 'datasets/global_corp', data: d.global_corporate_context });
  writes.push({ path: 'datasets/innovation', data: d.innovation_output });

  // programmes/{slug}  — one doc each, so you can edit individually
  d.government_programmes.programmes.forEach((p, i) => {
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || `prog-${i}`;
    writes.push({ path: `programmes/${slug}`, data: { ...p, order: i } });
  });

  return writes;
}

async function run() {
  const writes = planWrites(data);
  console.log(`${DRY ? '[dry-run] ' : ''}${writes.length} documents to write`);

  if (DRY) {
    writes.forEach(w => console.log('  ', w.path, '(' + JSON.stringify(w.data).length + ' bytes)'));
    console.log('Dry run complete — nothing written.');
    return;
  }

  // batched writes (Firestore batch limit is 500 ops)
  let batch = db.batch(), n = 0, total = 0;
  for (const w of writes) {
    batch.set(db.doc(w.path), w.data, { merge: true });
    if (++n === 450) { await batch.commit(); total += n; batch = db.batch(); n = 0; }
  }
  if (n) { await batch.commit(); total += n; }

  // stamp a version doc so the dashboard can show data freshness
  await db.doc('datasets/_version').set({
    data_version: data.meta.data_version,
    seeded_at: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  console.log(`Done. Wrote ${total} documents. data_version = ${data.meta.data_version}`);
}

run().catch(e => { console.error(e); process.exit(1); });
