/**
 * firestore-loader.js — OPTIONAL. Lets the dashboard read live data from Firestore.
 *
 * To enable Firestore mode, add these three tags to index.html, just BEFORE the
 * main inline <script> at the bottom of the file:
 *
 *   <script>window.RD_DEFER = true;</script>
 *   <script type="module" src="firebase/firebase-config.js"></script>
 *   <script type="module" src="firebase/firestore-loader.js"></script>
 *
 * In JSON-file mode (the default) this file is not loaded at all and the
 * dashboard reads ./data.json. Nothing else changes.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, collection, getDocs, doc, getDoc }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

window.RD_LOAD = async function () {
  const cfg = window.RD_FIREBASE_CONFIG;
  if (!cfg) throw new Error('window.RD_FIREBASE_CONFIG is not set — see firebase/firebase-config.js');
  const app = initializeApp(cfg);
  const db = getFirestore(app);

  const getDocData = async (path) => {
    const snap = await getDoc(doc(db, path));
    if (!snap.exists()) throw new Error('Missing Firestore document: ' + path);
    return snap.data();
  };
  const getColl = async (name) => {
    const out = {};
    (await getDocs(collection(db, name))).forEach(d => { out[d.id] = d.data(); });
    return out;
  };

  const [
    sources, meta, headline, national_gerd, composition, agency_shares,
    country, corporate_gap, global_corp, innovation, programmesMap
  ] = await Promise.all([
    getColl('sources'),
    getDocData('datasets/meta'),
    getDocData('datasets/headline'),
    getDocData('datasets/national_gerd'),
    getDocData('datasets/composition'),
    getDocData('datasets/agency_shares'),
    getDocData('datasets/country'),
    getDocData('datasets/corporate_gap'),
    getDocData('datasets/global_corp'),
    getDocData('datasets/innovation'),
    getColl('programmes'),
  ]);

  const programmes = Object.values(programmesMap)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Reassemble into the exact shape index.html expects.
  return {
    meta, sources,
    headline_indicators: headline.items,
    national_gerd,
    gerd_composition: composition,
    agency_shares,
    country_comparison: country,
    corporate_gap,
    global_corporate_context: global_corp,
    government_programmes: { programmes },
    innovation_output: innovation,
  };
};

// Data is registered; tell the dashboard to start.
if (typeof window.__bootObservatory === 'function') window.__bootObservatory();
