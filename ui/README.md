Place search uses the public [Photon](https://photon.komoot.io/) API and does not require an access token. Search results are based on OpenStreetMap data.

The frontend is a Next.js static export. Run `npm install`, then `npm run dev` (backend on port 3001) or `npm run build`. The production output is `out/`; run `npm test` after building. Set `NEXT_PUBLIC_FARO_URL` for telemetry, and `CHARGERCOVERAGE_ENABLE_DEBUG=true` at build time to include the debug query page and navigation. The API also needs its own debug endpoints enabled.

Run `npm run format` to format UI files, or `npm run format:check` to check them without changes.

The backend mounts `out/` at both `/static` and `/`. Render `index.html` and `sitemap.xml` with Jinja context `networks` (a list of names), and render `reachability.html` and `closest.html` with `network` (one name or null). The export includes network-specific SEO and matching Next page data, and URL-encodes network path segments. HTML autoescaping must be enabled. Other exported assets are static; `out/static/_next/` is also provided for servers that mount only `out/` at `/`. The home page refreshes its server-rendered network links from the API when available.
