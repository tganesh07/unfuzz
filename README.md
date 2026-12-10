# Byte Beauty

> Precision formatting and encoding in your browser — 100% client-side, zero backend, zero tracking, zero payload storage.

**Byte Beauty** is a privacy-first developer workbench built with Next.js (static export), TypeScript, CodeMirror 6, and a custom Vanilla CSS charcoal/teal design system.

## Tools Included (v1)

| Tool | Route | Highlights |
| --- | --- | --- |
| **SQL Formatter** | `/sql-formatter/` | 7 dialects (Standard SQL, PostgreSQL, MySQL, T-SQL, SQLite, BigQuery, PL/SQL), 2/4/Tab indent, `UPPER`/`lower`/`Keep` keyword case |
| **JSON Formatter & Validator** | `/json-formatter/` | Prettify & Minify, 2/4/Tab indent, recursive `Sort keys`, inline syntax error banner with line & column |
| **XML Formatter & Validator** | `/xml-formatter/` | Strict `DOMParser` + `xml-formatter` validation, Prettify & Minify, 2/4/Tab indent, `Inline text` toggle, CDATA & comment preservation |
| **URL Encode / Decode** | `/url-encoder/` | Encode & Decode, Component (`encodeURIComponent`) vs Full URI (`encodeURI`), `Space as +` toggle, one-click round-trip Swap |
| **String & Code Compare** | `/string-compare/` | Auto-senses & formats unformatted SQL, JSON, and XML before diffing, Side-by-side & Unified views, inline token highlights, Changes-only collapsing, and Prev/Next jump navigation |

## Privacy Guarantees

- **100% Client-Side Execution**: Every parser, formatter, and validator runs locally inside your browser tab.
- **Zero Backend & Zero Tracking**: Static HTML/JS/CSS export (`output: "export"`), self-hosted fonts (`IBM Plex Sans` + `JetBrains Mono`), zero analytics, zero telemetry, zero third-party CDNs.
- **Zero Payload Storage**: Input and output text are kept strictly in React memory—never saved to `localStorage`, `sessionStorage`, cookies, or IndexedDB. Only your light/dark theme choice is persisted in `localStorage`.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

- `npm run dev` — Start local Next.js dev server
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests (`vitest run`)
- `npm run build` — Build static production export into `out/`

## Configuration

Copy `.env.example` to `.env.local` if you want to override the canonical site URL:

```bash
NEXT_PUBLIC_SITE_URL=https://bytebeauty.dev
```

If unset, `src/config/site.ts` defaults to `https://bytebeauty.dev` for canonical metadata, `sitemap.xml`, and `robots.txt`.

## Extending with New Tools

Byte Beauty uses a central registry in `src/tools/registry.ts`. Adding a new tool automatically wires up:

1. Its dedicated static SEO route via `generateStaticParams()` and `generateMetadata()` in `src/app/[tool]/page.tsx`
2. Its entry in `sitemap.xml`
3. Its navigation link in the sticky header and footer
4. Its directory card on the home page

## Deploying to Cloudflare Pages

Byte Beauty is configured as a pure static Next.js export (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`), making Cloudflare Pages deployment zero-config:

1. Push this repository to GitHub (`tganesh07/byte-beauty`).
2. In the [Cloudflare Dashboard](https://dash.cloudflare.com/), go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the `byte-beauty` repository.
4. Configure the build settings:
   - **Framework preset**: `Next.js (Static HTML Export)` (or `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
5. Under **Environment variables** (Production & Preview), set:
   - `NODE_VERSION` = `20` (or `22`)
   - `NEXT_PUBLIC_SITE_URL` = `https://bytebeauty.dev` (or your custom Pages domain)
6. Click **Save and Deploy**. Cloudflare Pages will run `npm run build` and publish the static `out/` directory globally on Cloudflare's edge network.

## License

MIT
