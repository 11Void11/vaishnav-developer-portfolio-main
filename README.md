# Vaishnav K — Developer Portfolio

Backend systems. AI that shows its work.

Live: https://v.vaishnav-ack.workers.dev/
Stack: React 19 · TypeScript · TanStack Start · Vite · Tailwind CSS 4 · Framer Motion · Cloudflare Workers (via Nitro)

## ✏️ Adding a project or changing any content (no code)

All content — projects, skills, experience, certifications, hero, about, contact —
lives in **one file**: [`src/content/portfolio.json`](src/content/portfolio.json).
Never edit components to change copy.

**Easiest way — Content Studio:**

1. Open **`/admin`** on the live site (or `http://localhost:3000/admin` locally).
2. Add / edit / reorder projects, skills, experience, anything. Drafts auto-save in your browser.
3. Publish:
   - **One click:** paste a GitHub fine-grained token (repository access = only this repo,
     permission **Contents: Read and write**) and hit *Publish*. It commits the content file;
     Cloudflare redeploys automatically in ~1–2 minutes.
   - **Or manually:** *Download JSON*, replace `src/content/portfolio.json`, commit, push.

**New project checklist in the form:** headline (the big card line) · title · description ·
4 highlights · technologies · image (built-in key `clearpitch / redis / industrial / drivenet /
microgrid / vasnova / classifier`, or paste any image URL) · live / repo / video links ·
problem + how-it-works for the case study · honest status (limits and caveats — keep them).

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (Cloudflare module)
npm run preview
npm test
npx tsc --noEmit
```

## Deployment

Push to `main` on GitHub → Cloudflare builds (`npm run build`) and deploys automatically.
The build is configured for the Cloudflare Modules runtime through Nitro (`vite.config.ts`).

## Notes

- Project section uses a scroll-driven 3D fly-through (cards zoom past the camera).
  `prefers-reduced-motion` visitors get a calm stacked layout instead.
- Images are pre-optimized WebP/SVG in `src/assets/optimized/` — keep new artwork
  under ~150 KB so the page stays fast. No blocking page loader, by design.
- The seasonal snowfall effect was removed entirely (component, package, asset).
