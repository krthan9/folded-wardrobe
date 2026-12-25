# Folded

A mobile-first personal wardrobe, laundry lifecycle, outfit rotation, packing list, and interactive **3D Boutique Fitting Studio** built with React 18, Vite 6, Three.js, Express, Firebase Auth (Google Sign-In), and Firestore Enterprise.

## Features

- **3D Boutique Fitting Studio & Grid View:** Browse a generously spaced two-tier circular brass rack (upper rail for shirts/tops/outerwear/dresses; lower shelf for shoes/caps/bags) with real-time weighted cloth physics, procedural PBR woven fabric textures, photo color sampling, and a **Breeze** gust button.
- **Realistic 3D Male Fitting Model:** Tap any piece on the rack to instantly suit up the anatomically contoured 3D male model (non-overlapping slots for `head`, `body`, `bottoms`, `shoes`, and `bag`). Switch between **Studio**, **Rack**, and **Model 360°** views.
- **Laundry & Care Pipeline:** Move items through `Dirty → Washed → Dried → Ironed (Ready)` individually or in bulk.
- **Outfits & Wear Rotation:** Save outfit combinations, see readiness indicators, get least-worn ready picks, and log `+1 wear` (with optional auto-move to `Dirty`).
- **Packing Lists:** Plan trips, add clothes or whole outfits, check off packed items, and spot items that still need washing, drying, or ironing.

## Quick Start

```bash
bun install      # or: npm install
bun run dev      # or: npm run dev
```

Open `http://localhost:5173`. The read-only showcase with 12 sample items (including dresses, caps, and bags) loads immediately; **Sign in with Google** enables saving your own wardrobe to Firestore.

## Production Build & Cloud Run Deploy

See [HANDOFF.md](HANDOFF.md) for the complete architecture map, Firestore schema/rules, Starter Tier constraints, and exact build/slim/deploy commands (remember to prune `node_modules` to `express`-only before uploading to Cloud Run with `--no-build`).

## Handoff / Using on Another Account

When cloning onto a different laptop or Google account, replace `.firebaserc` and `firebase-applet-config.json` with your own Firebase / Google Cloud project configuration before enabling sign-in, releasing `firestore.rules`, or deploying.
