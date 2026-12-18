# Missing Link Website (`missinglinkwebsite`)

Interactive, node-themed marketing website for **Missing Link**, built with Next.js 15 (App Router), TypeScript, and Tailwind CSS, configured for **Firebase App Hosting**.

## Pages
- `/` (`src/app/page.tsx`): Interactive Node-Constellation Hero (`Get Started`, `Log In`), live metrics strip, interactive SPLC Supply Chain Playground, 3-Node Architecture, and 4-Step Node Workflow.
- `/platform` (`src/app/platform/page.tsx`): Deep-dive into core platform modules + interactive multi-hop Path Finder (`InteractivePathFinder`).
- `/ai-research` (`src/app/ai-research/page.tsx`): Interactive SEBI-safe AI research demo (`InteractiveAiDemo`) and validation pipeline.
- `/coverage` (`src/app/coverage/page.tsx`): Interactive sector coverage browser across 2,650+ Indian listed equities (`RELIANCE`, `JPL`, `BHARTIARTL`, `TATAMOTORS`, `HDFCBANK`, `HAL`, and more).
- `/about` (`src/app/about/page.tsx`): Mission, dual-backend architecture overview, and interactive FAQ accordion.
- `/legal` (`src/app/legal/page.tsx`): Educational research disclaimer, Privacy overview, and Terms of Use.

## Local Development

```bash
npm install
npm run dev
```

Configure optional `.env.local` to point CTA buttons to your local or custom subdomain terminal:

```env
NEXT_PUBLIC_APP_URL=https://app.missinglink.in
NEXT_PUBLIC_SITE_URL=https://missinglink.in
```

## Firebase App Hosting Setup (Root Domain + Subdomain App)

Missing Link uses **two separate Firebase App Hosting backends** inside the same Firebase project (`missinglink-976f0`):

1. **Website Backend (`missinglinkwebsite`, root domain, e.g. `missinglink.in` & `www.missinglink.in`):**
   - Connect GitHub repo `ifthenelsedigital/missinglinkwebsite` (`main` branch).
   - App Hosting reads [`apphosting.yaml`](./apphosting.yaml) and builds Next.js 15 automatically.
   - In **Firebase Console -> App Hosting -> Settings -> Custom domains**, attach `missinglink.in` (and `www.missinglink.in`).

2. **Web Terminal Backend (`missinglink`, subdomain, e.g. `app.missinglink.in`):**
   - Connect GitHub repo `ifthenelsedigital/missinglink` (`main` branch).
   - App Hosting reads the root `apphosting.yaml` in `missinglink` (`npm run build:web` -> `expo export --platform web`, served by `scripts/serveWebDist.mjs`).
   - Add your `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_GEMINI_API_KEY` secrets to Google Cloud Secret Manager (`firebase apphosting:secrets:set <SECRET_NAME>`).
   - In **Firebase Console -> App Hosting -> Settings -> Custom domains**, attach `app.missinglink.in` and add the DNS `A` / `CNAME` / `TXT` records at your DNS provider.
