# Pro Auction

Multi-tenant live sports auction platform. Firebase Auth + Firestore +
Cloud Functions, four static PWA-enabled pages, no build step.

## Structure
```
index.html          landing page (links to admin.html / super-admin.html)
admin.html           Event Owner console
super-admin.html     Platform Owner console
leader.html           Team Leader bidding client   (?auction=<id>)
live.html              Public live display          (?auction=<id>)
manifest.json / sw.js / pwa-install.js    PWA install + offline cache
icons/                 App icons (replace placeholders with real branding)
firestore.rules              Security Rules
firestore.indexes.json    Composite indexes
functions/                Cloud Functions (auto-close, bid validation, wallet
                            validation, logging, notifications)
setup/bootstrap-superadmin.js   Run ONCE locally to create the first
                                   Super Admin account (needs a Firebase
                                   service account key — never commit it)
setup/auth.js                        Reference-only auth module (not imported
                                        by any page — each page embeds its own
                                        auth logic by design)
docs/                          Architecture, database, and audit write-ups
```

## Before deploying
1. Fill in `firebaseConfig` (the `YOUR_API_KEY` etc. placeholders) in
   `admin.html`, `super-admin.html`, `leader.html`, and `live.html`.
2. Fill in `CLOUDINARY_CLOUD_NAME` in `admin.html`.
3. Replace the placeholder icons in `icons/` with your real branding.

## Deploy
```bash
npm install -g firebase-tools
firebase login
firebase init            # select Hosting + Firestore + Functions,
                          # point Hosting's public dir to the repo root
firebase deploy
```

## First Super Admin
```bash
cd setup
npm install firebase-admin
# Download a service account key from Firebase Console -> Project Settings
# -> Service Accounts, save it as serviceAccountKey.json in this folder
node bootstrap-superadmin.js
```
