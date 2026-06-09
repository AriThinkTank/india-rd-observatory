# Firebase Firestore — setup & operation

This guide turns the optional Firebase backend on. The dashboard works fine
**without** any of this (it reads `data.json`). Do this only if you want a live,
queryable database. `data.json` always stays the source of truth that seeds it.

## 0. Concepts in one paragraph

`data.json` on your machine is the master copy. A small Node script
(`seed_firestore.mjs`) pushes it into Firestore using a **service-account key**
(an admin credential that stays on your machine and is git-ignored). The public
dashboard then *reads* Firestore using ordinary **web config** values (not
secret). Security rules allow anyone to read the published data and allow no one
to write from the browser.

## 1. Create the project

1. Go to <https://console.firebase.google.com> and create a project.
2. Build -> **Firestore Database** -> Create database -> **Native mode** ->
   pick a region close to your users (e.g. `asia-south1` Mumbai).

## 2. Get the admin key (for seeding)

1. Project settings (gear icon) -> **Service accounts**.
2. **Generate new private key** -> save the downloaded JSON as
   `firebase/service-account.json`.
3. Confirm it is git-ignored: it's listed in `.gitignore`. **Never commit it.**

## 3. Seed the database

```bash
npm install firebase-admin
node firebase/seed_firestore.mjs --dry-run   # preview the 37 documents
node firebase/seed_firestore.mjs             # write them
```

The script is **idempotent** — re-run it any time `data.json` changes and it
overwrites existing documents and adds new ones. This is your update workflow in
Firestore mode: edit `data.json`, re-run the seed.

## 4. Publish the security rules

In `firebase/firestore.rules` (public read, client writes denied). Apply them
either in the console (Firestore -> Rules -> paste -> Publish) or with the
Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```

## 5. Point the dashboard at Firestore

1. Get your **web** config: Project settings -> General -> Your apps -> add a
   **Web app** -> copy the `firebaseConfig` values.
2. Paste them into `firebase/firebase-config.js` (these are public, safe to
   commit).
3. In `index.html`, just **before** the main inline `<script>` at the bottom,
   add these three lines:

   ```html
   <script>window.RD_DEFER = true;</script>
   <script type="module" src="firebase/firebase-config.js"></script>
   <script type="module" src="firebase/firestore-loader.js"></script>
   ```

   `RD_DEFER` tells the dashboard to wait; the loader fetches all documents,
   reassembles them into the exact shape the dashboard expects, and starts it.
   No rendering code changes. The data-source label in the sidebar will read
   "Firestore".

To switch back to the static file, remove those three lines.

## Cost

A page load is ~12 document reads. For personal/research traffic this stays
comfortably within Firestore's free tier. The dataset is a few tens of KiB.

## Troubleshooting

- **"Missing firebase/service-account.json"** — you haven't done step 2, or the
  file is in the wrong place. It must be at `firebase/service-account.json`.
- **Dashboard shows the data.json error in Firestore mode** — the three tags
  aren't before the main script, or `firebase-config.js` still has placeholder
  values, or the rules aren't published (reads denied).
- **Permission denied in console logs** — publish `firestore.rules` (step 4).
