# Deploying E-Com to Vercel

The site is static: `npm run build` writes everything to `dist/`. `vercel.json` holds the build settings, so the import needs no manual configuration.

## First deploy (once)

1. Open https://vercel.com/new and import the GitHub repository `Hanthana09/magento-visualized`.
2. Vercel reads `vercel.json`: framework Vite, `npm ci`, `npm run build`, output `dist`. Node 22 comes from `engines` in `package.json`. Leave these as they are.
3. Project name: `e-com` (or anything without "magento", since it becomes the `*.vercel.app` domain).
4. Deploy. Every push to `main` then deploys to production, and every pull request gets a preview URL.

## Domain and SITE_URL

- With no custom domain, `scripts/share-pages.ts` uses Vercel's `VERCEL_PROJECT_PRODUCTION_URL` for canonical links, `og:image` and `sitemap.xml`.
- With a custom domain, add it under Project → Settings → Domains and set the environment variable `SITE_URL=https://your-domain` (Production). Redeploy so the share pages pick it up.
- Keep "magento" out of the domain: Adobe's trademark guidelines require written permission for that.

## After the first deploy

- Open `/l/plugins/` and check the link preview with a tool such as https://www.opengraph.xyz/.
- Submit `https://<domain>/sitemap.xml` in Google Search Console (optional).
- Record the live URL in `docs/PROGRESS.md` and in the launch post.

## What vercel.json adds

- `trailingSlash: true`, so `/l/plugins` redirects to the canonical `/l/plugins/`.
- One-year immutable caching for `/assets/*` (file names carry content hashes).
- Basic security headers (`nosniff`, referrer policy, no framing, no camera, microphone or geolocation).
