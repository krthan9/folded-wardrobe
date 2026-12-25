# Folded — Project Handoff for Claude

**Folded** is a mobile-first personal wardrobe, laundry lifecycle, outfit rotation, packing list, and interactive **3D Boutique Fitting Studio** web app built with React 18, Vite 6, Three.js, Express, Firebase Auth (Google Sign-In), and Firestore Enterprise.

It is live on **Google Cloud Run** under the billing-free **Google Cloud Starter Tier** (no billing attached).

---

## 1. Live Deployment & Cloud Environment

| Property | Value |
| --- | --- |
| **Live URL** | `https://folded-wardrobe-536775983987.asia-southeast1.run.app` |
| **Alternate Cloud Run URL** | `https://folded-wardrobe-dtu57suema-as.a.run.app` |
| **Cloud Run Service** | `folded-wardrobe` (active revision: `folded-wardrobe-00006-m6v`, `Ready: True`) |
| **GCP Project ID** | `glowing-voyage-h3zd3` (project number: `536775983987`) |
| **Tier** | **Google Cloud Starter Tier** (`google/system:managedBy/GCP-SaaS`, billing-free) |
| **Canonical Region** | `asia-southeast1` |
| **Firebase Web App ID** | `1:536775983987:web:cb97a878d9fdcfeaf23b06` |
| **Firebase Config File** | `firebase-applet-config.json` (includes `firestoreDatabaseId: "closetly-db"`; never commit API secrets if adding private keys) |
| **Firestore Enterprise DB** | `closetly-db` (`freeTier: true`, `freeTierLimited: true`, `asia-southeast1`) |
| **Firestore Security Rules** | `firestore.rules` (audited **4/5**, released ruleset: `74233e1d-831c-4f5c-9b9d-4d292918e203`) |
| **Auth Domains Authorized** | `folded-wardrobe-536775983987.asia-southeast1.run.app`, `folded-wardrobe-dtu57suema-as.a.run.app`, `localhost` |
| **Git Repository** | Not initialized yet (`git init` recommended) |

### Important Starter Tier Constraints
- **Do NOT** run `gcloud services enable` (core APIs are pre-enabled).
- **Do NOT** attach a billing account or provision unbundled paid products (e.g., Cloud Storage, Cloud Functions, Secret Manager) unless the user explicitly upgrades.
- Photos are intentionally **canvas-compressed client-side** to JPEG data URLs (max 640 px, quality 0.72, validated `<= 400000` chars) and stored directly in Firestore documents — zero Cloud Storage needed.
- **No `Dockerfile`**: deploys via `gcloud alpha run deploy --source . --no-build --base-image=nodejs22 --run-upload --max=1 --no-cpu-boost`.

---

## 2. Implemented Features

1. **Closet (`ClosetView.jsx`)**
   - Default **3D Boutique Fitting Studio** (`WardrobeRack3D.jsx`) + toggleable **2D Grid** view.
   - Search, status filter chips (`All`, `Ironed`, `Dried`, `Washed`, `Dirty`, `Favorites`), category filter chips (`All`, `Tops`, `Bottoms`, `Outerwear`, `Dresses`, `Shoes`, `Caps`, `Bags`, `Accessories`), rotation sorting (`Least worn first`, `Longest since worn`, `Most worn`, `Recently added`, `Name A–Z`).
   - Full CRUD (`ItemModal.jsx`): camera capture (`capture="environment"`), gallery upload, automatic image compression, color label + swatch picker, category, season, occasion, care status, favorite toggle, manual wear count adjuster, notes, and delete (which also cleans up item references from outfits and packing lists via a Firestore batch write).
   - Unauthenticated visitors see a **read-only showcase** of 12 curated sample items (with generated studio photography in `public/images/*.jpg`); saving/editing triggers `signInWithPopup` Google Sign-In. Signed-in users with an empty closet can optionally click **Try 6 Example Pieces** to seed real Firestore docs owned by their UID.

2. **3D Boutique Fitting Studio (`WardrobeRack3D.jsx`, `garment3D.js`, `maleModel3D.js`)**
   - **Two-tier circular brushed-brass rack** with generous non-overlapping arc spacing:
     - Upper hanging rail (`tops`, `bottoms`, `outerwear`, `dresses`) on walnut hangers (with brass trouser bar for pants).
     - Lower circular display shelf (`shoes`, `caps`, `bags`) on raised travertine pucks.
   - **Sculpted 3D garments with procedural PBR textiles** (`256×256` bump + grain maps for linen weave, diagonal denim twill, chunky ribbed knit, brushed wool gabardine, silk satin sheen, pebbled leather) + baked vertex-color fold ambient occlusion + tailored details (collars, epaulettes, storm flap, double-breasted buttons, waist belts/sashes, belt loops, sneaker mudguard/eyelets/laces, 6-panel curved baseball cap, leather tote feet & brass clasp).
   - **Weighted real-time cloth vertex physics**: pinned shoulders, angular spin lag, centrifugal skirt/coat flare, traveling pleat ripples, and a **Breeze** gust button.
   - **Photo color sampling** (`extractPhotoStyle`): samples center crop of uploaded photos to color the 3D garment (maps photo texture directly when high color variance indicates a patterned print).
   - **Anatomically contoured 3D male fitting model** (`LatheGeometry` torso, limbs, facial silhouette, layered swept hair, warm matte skin sheen, base compression shorts) on a matching podium.
   - **Click/tap any garment on the rack to instantly suit up the model** (no drag-and-drop). Clicking the same piece again takes it off.
   - **Strict non-overlapping slots on the model**:
     - `head` → `caps`
     - `body` → strictly **one** of `tops`, `outerwear`, or `dresses` (never layered/clipped!)
     - `bottoms` → `bottoms` (auto-cleared when wearing a `dresses` item; wearing pants auto-clears a dress)
     - `shoes` → `shoes`
     - `bag` → `bags` or `accessories`
   - **Camera modes**: `Studio` (rack + model side-by-side), `Rack` (close-up), `Model` (zoomed 360° spin on the dressed model).
   - **Wearing tray** below the canvas to remove individual worn items or clear all.

3. **Laundry & Care Pipeline (`LaundryView.jsx`)**
   - 4-stage lifecycle: `dirty` → `washed` → `dried` → `ironed` (Fresh / Ready).
   - Per-stage count tabs, one-tap advance/undo per item, and bulk stage advance buttons (*Move all to Washed / Dried / Ironed*).

4. **Outfits & Wear Tracking (`OutfitsView.jsx`, `OutfitModal.jsx`, `WearOutfitModal.jsx`)**
   - Save multi-piece outfit combos (up to 12 unique items).
   - Composite photo collage, favorite toggle, readiness badge (flags if any piece is not `ironed`), **Least-worn ready pick** rotation suggestion.
   - **Wear Today** modal logs `+1 wear` on the outfit and every piece inside it, updates `lastWornAt`, and lets the user toggle which pieces move straight to `dirty`.

5. **Packing Lists (`PackingView.jsx`, `TripModal.jsx`, `PackPickerModal.jsx`)**
   - Create trips (name, destination, dates, notes), add individual garments or whole outfits in one tap, check off packed items with progress bar, and highlight any item still needing wash/dry/iron (with inline **Mark Ironed** action).

---

## 3. Codebase Map (~8,463 lines total)

```text
/home/antigravity/
├── package.json                  # Runtime dep: express ONLY; frontend libs in devDependencies
├── server.js                     # Express static server serving ./dist + /api/health (37 lines)
├── vite.config.js                # Vite + React build -> ./dist
├── index.html                    # Mobile-first HTML shell, Fraunces + DM Sans Google Fonts
├── .firebaserc                   # Active GCP/Firebase project (glowing-voyage-h3zd3)
├── firebase-applet-config.json   # Public Firebase Web SDK config + firestoreDatabaseId
├── firebase-blueprint.json       # Schema blueprint kept in sync with firestore.rules
├── firestore.rules               # Owner-scoped least-privilege security rules (202 lines, 4/5)
├── .gcloudignore                 # Anchors /src/, /public/, /HANDOFF.md (preserves node_modules/**/src/)
├── public/images/                # 10 optimized studio preview JPEGs (44–113 KB each)
└── src/
    ├── main.jsx                  # React root mount
    ├── firebase.js               # Firebase init, named DB, Google Sign-In guard, error logger (84 lines)
    ├── App.jsx                   # Auth-gated onSnapshot sync, all CRUD handlers, tabs, modals (918 lines)
    ├── styles/index.css          # Warm editorial linen Vanilla CSS design system (1,977 lines)
    ├── lib/
    │   ├── constants.js          # Categories (incl. caps & bags), care stages, 12 sample items (352 lines)
    │   ├── imageUtils.js         # Canvas JPEG compression + relative date formatters (96 lines)
    │   ├── garment3D.js          # Sculpted 3D garments, PBR fabric maps, cloth physics (1,254 lines)
    │   └── maleModel3D.js        # LatheGeometry male fitting model & slot anchors (360 lines)
    └── components/
        ├── ClosetView.jsx        # 3D Studio / Grid toggle, search, filters, sorting (324 lines)
        ├── WardrobeRack3D.jsx    # Three.js boutique studio, tap-to-suit-up, camera modes (1,142 lines)
        ├── LaundryView.jsx       # 4-stage care pipeline & bulk actions (151 lines)
        ├── OutfitsView.jsx       # Outfit cards, least-worn suggestion, Wear Today (284 lines)
        ├── PackingView.jsx       # Trip switcher, progress bar, care warnings (292 lines)
        ├── ItemModal.jsx         # Add/Edit garment sheet with camera/gallery capture (359 lines)
        ├── OutfitModal.jsx       # Create/Edit outfit picker sheet (212 lines)
        ├── TripModal.jsx         # Create/Edit packing list sheet (144 lines)
        ├── PackPickerModal.jsx   # Pick garments or whole outfits for a trip (125 lines)
        ├── WearOutfitModal.jsx   # Log +1 wear & send selected items to Dirty (108 lines)
        └── ConfirmModal.jsx      # Custom confirmation dialog (42 lines)
```

---

## 4. Firestore Data Model & Security Rules

All three top-level collections are strictly owner-scoped (`ownerId == request.auth.uid`) with client queries gated inside `onAuthStateChanged` (`where('ownerId', '==', ownerId)`):

- **`/items/{itemId}`**: `ownerId` (immutable), `name` (1–80), `category` (`tops | bottoms | outerwear | dresses | shoes | caps | bags | accessories`), `color` (≤40), `colorHex` (`#RRGGBB`), `season` (`all | spring | summer | autumn | winter`), `occasion` (`casual | work | formal | active | travel`), `careStatus` (`dirty | washed | dried | ironed`), `favorite` (bool), `wearCount` (int 0–10000), `lastWornAt` (optional timestamp|null), `photoDataUrl` (≤400000; empty, base64 JPEG/PNG/WebP, `/images/*`, or `https://...`), `notes` (≤400), `createdAt` (immutable timestamp), `updatedAt` (timestamp).
- **`/outfits/{outfitId}`**: `ownerId`, `name`, `occasion`, `itemIds` (unique list, ≤12), `favorite`, `wearCount`, `lastWornAt`, `notes`, `createdAt`, `updatedAt`.
- **`/packingLists/{listId}`**: `ownerId`, `name`, `destination`, `startDate` (`YYYY-MM-DD` or `""`), `endDate` (`YYYY-MM-DD` or `""`), `itemIds` (unique list, ≤80), `packedItemIds` (unique subset of `itemIds`, ≤80), `notes`, `createdAt`, `updatedAt`.
- Default deny on `/{document=**}`.

### Known Minor Security Hardening Backlog (from 4/5 Audit)
1. Pin `createdAt == request.time` on create and `updatedAt == request.time` on create/update (note: `handleSeedSamples` still writes historical `lastWornAt` JS Dates, so keep `lastWornAt` flexible).
2. Tighten `https://` regex in `isValidPhoto()` to reject whitespace and cap external URL length at `<= 2048` (keeping `<= 400000` for data URLs).
3. Tighten `isValidIsoDateOrEmpty()` month/day ranges and enforce `startDate <= endDate` when both are non-empty.
4. Keep `isValidUniqueIdList()` bounds (and enforce string/length validation client-side since CEL can't iterate arbitrary 80-element lists).

---

## 5. Development, Build & Deploy Workflow

**Important packaging gotcha:**
- `package.json` intentionally puts `express` alone in `dependencies` and all frontend/build libraries (`react`, `vite`, `firebase`, `three`, `lucide-react`) in `devDependencies`.
- Full `node_modules` with devDeps is ~310 MB, which **exceeds Cloud Run's 250 MiB upload limit**!
- Always **slim `node_modules` down to production-only** after `bun run build` and before deploying.
- Always keep `/src/` **root-anchored** (with leading slash) in `.gcloudignore` — an unanchored `src/` silently strips `node_modules/finalhandler/node_modules/debug/src/index.js` and crashes Express on Cloud Run startup!

```bash
# 1. Restore dev dependencies for local dev or building
bun install

# 2. Run locally (note: Google Sign-In works on http://localhost:5173 or the live Cloud Run URL, not 127.0.0.1)
bun run dev

# 3. Build production bundle (./dist)
bun run build
node --check server.js

# 4. Slim node_modules down to express-only (~5 MB) before Cloud Run deploy
rm -rf node_modules && npm install --omit=dev --no-audit --no-fund

# 5. If firestore.rules changed, audit (>= 4/5) then release:
gcloud alpha firebase security-rules release "cloud.firestore/closetly-db" \
  --source=firestore.rules --project="glowing-voyage-h3zd3" --quiet

# 6. Deploy to Cloud Run (Starter Tier flags required)
CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy folded-wardrobe \
  --project="glowing-voyage-h3zd3" \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region=asia-southeast1 --allow-unauthenticated \
  --max=1 --no-cpu-boost \
  --labels=managed-by=antigravity --quiet
```

Note: Vite prints a chunk-size warning (~1.24 MB minified / ~322 kB gzipped) because `three` and `firebase` are bundled into one JS chunk. Adding `manualChunks` in `vite.config.js` is an easy win.

---

## 6. High-Impact Upgrade Ideas Next

- **Initialize Git & GitHub repo** for version control and rollbacks.
- **Photorealistic rigged `.glb` humanoid models** (`GLTFLoader`) with a **Male / Female / Neutral model switcher**, natural poses, and realistic skin/hair shaders.
- **Save Model Look as Outfit + Log Wear** directly from the 3D Fitting Studio bar.
- **Code-split `three` & lazy-load `WardrobeRack3D`** so Grid, Laundry, Outfits, and Pack open instantaneously on slower mobile connections.
- **Real photo-to-garment background removal / segmentation** (or optional AI clothing auto-tagging) when adding clothes.
- **Bulk laundry presets / wash reminders** (e.g., "track wears since last wash" so shirts auto-flag Dirty after 1–2 wears and jeans after 4–5 wears).
- **PWA manifest + icons + service worker** so it installs cleanly on Android/iOS home screens.
- **Optional free short custom domain**: `folded-closet.cloud.run` or `my-folded.cloud.run` (takes 8–10 s to propagate; remember to add it to Firebase Auth authorized domains afterward!).
- **Seed note**: `handleSeedSamples` currently seeds `SAMPLE_ITEMS` (now 12 items including dresses, caps & bags) — update the button label in `ClosetView.jsx` from `"Try 6 Example Pieces"` to `"Try 12 Example Pieces"` for exact accuracy!
