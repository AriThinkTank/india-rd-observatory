/**
 * firebase-config.js — OPTIONAL (Firestore mode only).
 *
 * These are the PUBLIC web-app config values from your Firebase project
 * (Project settings -> General -> "Your apps" -> Web app -> SDK setup/config).
 * They are safe to expose in client code and commit to a public repo — they are
 * NOT secrets. Access is controlled by firestore.rules, not by hiding these.
 *
 * Do NOT put a service-account key here. That key (used only by
 * seed_firestore.mjs on your machine) must never reach the browser or GitHub.
 *
 * Replace the placeholder values below with your project's values.
 */
window.RD_FIREBASE_CONFIG = {
  apiKey: "REPLACE_WITH_YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};
