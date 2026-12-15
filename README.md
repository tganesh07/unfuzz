# Unfuzz

> Precision formatting, encoding, and diffing in your browser — 100% client-side, zero backend, zero tracking, zero payload storage.

**Unfuzz** ([unfuzz.app](https://unfuzz.app)) is a privacy-first developer workbench built with Next.js (static export), TypeScript, CodeMirror 6, and a custom Vanilla CSS charcoal/teal design system.

## Tools Included

| Tool | Route | Highlights |
| --- | --- | --- |
| **SQL Formatter** | `/sql-formatter/` | Auto-detect + 7 dialects (Standard SQL, PostgreSQL, MySQL, T-SQL / SQL Server, SQLite, BigQuery, PL/SQL), resilient `[Database].[Schema].[Table]` support, 2/4/Tab indent, `UPPER`/`lower`/`Keep` keyword case |
| **JSON Formatter & Validator** | `/json-formatter/` | Prettify & Minify, 2/4/Tab indent, recursive `Sort keys`, inline syntax error banner with line & column |
| **XML Formatter & Validator** | `/xml-formatter/` | Strict `DOMParser` + `xml-formatter` validation, Prettify & Minify, 2/4/Tab indent, `Inline text` toggle, CDATA & comment preservation |
| **URL Encode / Decode** | `/url-encoder/` | Encode & Decode, Component (`encodeURIComponent`) vs Full URI (`encodeURI`), `Space as +` toggle, one-click round-trip Swap |
| **String & Code Compare** | `/string-compare/` | Auto-senses & formats unformatted SQL, JSON, and XML before diffing, Side-by-side & Unified views, inline token highlights, Changes-only collapsing, and Prev/Next jump navigation |
| **JWT Decoder & Inspector** | `/jwt-decoder/` | Decodes JWT & `Authorization: Bearer` tokens 100% locally with Header/Payload JSON highlighting, `alg: none` warning, and live `exp`/`iat`/`nbf` local & UTC claim inspection |
| **Base64 Encode / Decode** | `/base64/` | UTF-8 safe Standard & URL-safe Base64 encoding/decoding with optional padding removal, 76-char MIME wrapping, and one-click round-trip Swap |
| **JSON ↔ YAML / CSV Converter** | `/json-converter/` | Bidirectional JSON ↔ YAML, JSON → CSV with dot-notation flattening & RFC 4180 quoting, and CSV → JSON with custom delimiters & type coercion |
| **Regex Tester** | `/regex-tester/` | Live inline match highlighting (`g`/`i`/`m`/`s`/`u`), numbered & named capture groups, Replace preview, and developer presets |
| **Hash & HMAC Generator** | `/hash-generator/` | Web Crypto SHA-256/512/384/1, RFC 1321 MD5, HMAC-SHA256/512, hex/HEX/Base64 output, and instant expected-checksum verification |
| **Timestamp & Timezone Converter** | `/timestamp/` | Auto-detects Unix s/ms/µs/ns epochs and ISO/RFC/SQL dates with live clock, relative deltas, and multi-timezone conversion |
| **Cron Expression Explainer** | `/cron-parser/` | Translates 5-field POSIX cron expressions and `@macros` into plain English with field breakdown and next UTC/Local run times |
| **Text Cleaner & SQL IN Builder** | `/text-tools/` | Trim, deduplicate, natural-sort, change case, and convert raw lists into SQL `IN (...)` clauses, JSON arrays, or CSV |
| **UUID & Secret Generator** | `/generators/` | CSPRNG UUID v7 (time-ordered), UUID v4, prefixed URL-safe API keys, hex secrets, and unbiased passwords with entropy calculation |

## Keyboard Shortcuts

- `⌘K` / `Ctrl+K` — Open Quick Tool Switcher (search across all 14 tools)
- `↑` / `↓` + `Enter` — Navigate and jump to the selected tool
- `⌘⇧L` / `Ctrl+Shift+L` — Toggle Dark / Light theme
- `Alt+H` — Go to Unfuzz Home directory
- `?` — Open Keyboard Shortcuts help modal (outside inputs & editors)
- `Esc` — Close open palette, menu, or modal

## Privacy Guarantees

- **100% Client-Side Execution**: Every parser, formatter, diff engine, and validator runs locally inside your browser tab.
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
NEXT_PUBLIC_SITE_URL=https://unfuzz.app
```

If unset, `src/config/site.ts` defaults to `https://unfuzz.app` for canonical metadata, `sitemap.xml`, and `robots.txt`.

## Extending with New Tools

Unfuzz uses a central registry in `src/tools/registry.ts`. Adding a new tool automatically wires up:

1. Its dedicated static SEO route via `generateStaticParams()` and `generateMetadata()` in `src/app/[tool]/page.tsx`
2. Its entry in `sitemap.xml`
3. Its navigation link in the sticky header and footer
4. Its directory card on the home page

## Deploying to Cloudflare Pages

Unfuzz is configured as a pure static Next.js export (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`), making Cloudflare Pages deployment zero-config:

1. Push this repository to GitHub (`tganesh07/unfuzz`).
2. In the [Cloudflare Dashboard](https://dash.cloudflare.com/), go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the `unfuzz` repository.
4. Configure the build settings:
   - **Framework preset**: `None`
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
5. Under **Environment variables** (Production & Preview), set:
   - `NODE_VERSION` = `22`
   - `NEXT_PUBLIC_SITE_URL` = `https://unfuzz.app`
6. Click **Save and Deploy**. Cloudflare Pages runs `npm run build` and publishes the static `out/` directory globally on Cloudflare's edge network.

## License

MIT
