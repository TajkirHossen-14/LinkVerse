# LinkVerse

**One link, every shape.**

LinkVerse is a free, single-page static tool that shortens any link and instantly turns it into a customizable QR code or barcode. No sign-up, no backend, no server-side storage — everything except the link-shortening call runs entirely in the browser.

---

## 1. Currently completed features

### Link shortening
- TinyURL free API as the **primary** service, **is.gd** as an automatic fallback (9 s timeout on each)
- **Custom alias** support via is.gd (`is.gd/your-alias`), validated as 5–30 chars `[A-Za-z0-9_]`
- URL normalization — `example.com/page` is accepted and upgraded to `https://`
- Copy-to-clipboard, plus "Generate QR" / "Generate Barcode" quick actions that hand the result to the other tools
- Inline, human-readable error states for invalid URLs, taken aliases, timeouts and network failures

### QR codes (`qr-code-styling`)
- Live preview that re-renders on every control change (debounced 180 ms)
- Foreground, background and **separate corner-marker color**
- Module styles: square, rounded, dots, classy, extra-rounded
- Error-correction levels L / M / Q / H
- Size 160–1024 px (preview capped at 380 px; exports use the real chosen size)
- Center **logo upload** (≤ 2 MB) — automatically raises error correction to **H** so the code stays scannable
- **Gradient fills** — linear or radial, with a second colour stop, 0–360° rotation and an option to apply the gradient to the corner markers too
- **Custom frames** — simple border, card + editable label (e.g. “SCAN ME”), or corner brackets, in any colour. The CSS preview and the exported raster are driven by the same settings
- **Style presets** — four built-ins (Signal, Blue → Amber, Midnight, Retail tag) plus unlimited user presets saved in `localStorage`, with save/delete
- **Shareable style links** — the full style + content is Base64-encoded into the URL hash (`#qr=…`); opening such a link restores every setting and jumps to the QR tab
- **Scan-back / decode** — upload any QR image and `jsQR` reads it back to text in-browser (large photos are downscaled to 1000 px first); decoded text can be copied or pushed straight into the editor
- Export as **PNG, SVG and PDF**. Framed codes are composed onto a canvas for PNG/PDF; the PDF preserves the composed aspect ratio so the label frame isn't squashed

### Barcodes (`JsBarcode`)
- Formats: **Code128, Code39, EAN-13, EAN-8, UPC-A, ITF, Codabar**
- Per-format hint text and **live validation** — invalid values produce an explanatory message instead of a broken image
- Switching format auto-substitutes a valid sample value when the current value can't be encoded
- Bar color, background, bar width (1–5), height (40–220), optional value text
- Export as **SVG** (vector) and **PNG** (rasterized at 3× for print quality)

### History & batch
- Last 15 generations stored in `localStorage` under `linkverse.history`, deduplicated
- Each entry offers copy and "reuse" (loads it back into the matching editor)
- **Export history as CSV or JSON.** CSV is quoted, quote-escaped and UTF-8 BOM-prefixed for Excel; cells starting with `=`, `+`, `-` or `@` are apostrophe-prefixed so a pasted link can't execute as a spreadsheet formula
- **Batch mode:** up to 25 links at once → short links (throttled 350 ms between calls), QR codes, or Code128 barcodes
- **Batch output format picker:** PNG, SVG or PDF (hidden automatically when the output is short links). Batch QR codes inherit the current style, gradient and frame
- **Batch ZIP download** via JSZip — every generated file bundled into one archive, with duplicate filenames automatically de-duplicated. Object URLs from the previous run are revoked before each new run

### Offline
- A **service worker** (`sw.js`) caches the app shell and the CDN libraries, so the QR and barcode generators keep working with no connection
- Same-origin requests are **network-first** (so edits appear immediately), vendor CDN assets are **cache-first**, and the shortener APIs are **never cached** — a stale short link would be wrong

### Design & accessibility
- **Space Grotesk** display / **Inter** body / **JetBrains Mono** for every link and code string
- Signal Blue `#3654FF` on Paper `#F5F6F8` (light) and Void `#0E0F13` (dark), Amber `#FFB020` used sparingly (QR corner markers, badges, hover states, brand mark)
- Custom SVG brand mark (gradient QR frame with an amber corner eye and barcode stripes), reused as `favicon.svg`
- Nav links absolutely centred in the bar so they stay centred regardless of brand/action widths
- Layered hero backdrop: blue + amber colour blooms, a masked QR-module grid, two slowly drifting module clusters, plus a fixed page-wide ambient wash
- Signature **"Unfold" hero animation**: long URL → short link → QR grid → barcode stripes, with a sweeping scan line; triggered on scroll via `IntersectionObserver` and looped every 8 s
- QR-module grid echoed as faint texture in the hero background, section dividers and footer
- Dark/light toggle persisted in `localStorage`, applied **before first paint** to avoid a flash; shows a **moon in dark mode and a sun in light mode**
- On mobile the theme and GitHub buttons relocate **into** the dropdown menu (same DOM nodes are moved, not cloned), leaving only the hamburger on the right
- Wordmark is two-tone: **Link** in ink, **Verse** in Signal Blue
- Mobile menu opens with a smooth `max-height` + `opacity` + `padding` ease (not a snap), the rows stagger in behind it, and the hamburger glyph rotates 90° on the swap. Collapsed state is fully inert (`visibility:hidden`, `pointer-events:none`) so hidden links aren't tabbable. Reduced-motion users get an instant open with no stagger.
- Full keyboard support: skip link, visible `:focus-visible` outlines, arrow-key tab navigation (ARIA tablist), `Esc` closes the mobile menu, ARIA-wired accordion
- Responsive to 390 px — nav collapses to a hamburger, tool tabs and panels stack vertically
- `prefers-reduced-motion` disables the unfold sequence, scan line and all hover transforms

---

## 2. Functional entry URIs

This is a single page with anchor-based navigation. There is no server API.

| Path / anchor | Purpose |
|---|---|
| `index.html` | Entire application |
| `#hero-section` | Hero + primary URL input (`#hero-input`) |
| `#workspace-section` | Tabbed tool workspace |
| `#panel-shortener` | Shortener tab (default) |
| `#panel-qr` | QR code generator |
| `#panel-barcode` | Barcode generator |
| `#history-section` | Recent generations + batch mode |
| `#how-section` | How It Works |
| `#features-section` | Feature grid |
| `#faq-section` | FAQ accordion |

Links carrying `data-tab-link="shortener|qr|barcode"` (in the navbar and footer) scroll to the workspace **and** activate the matching tab.

### External APIs consumed
| Service | Endpoint | Role |
|---|---|---|
| TinyURL | `https://tinyurl.com/api-create.php?url=…` | Primary shortener |
| is.gd | `https://is.gd/create.php?format=json&url=…&shorturl=…` | Fallback + custom aliases |

Both are authorization-free and CORS-enabled.

---

## 3. Data models & storage

No database and no server storage. Two `localStorage` keys:

| Key | Shape |
|---|---|
| `linkverse.theme` | `"light"` \| `"dark"` |
| `linkverse.history` | `Array<{ id, type: "short"\|"qr"\|"barcode", text, extra, at }>` (max 15) |
| `linkverse.presets` | `{ [presetName]: StyleObject }` — user-saved QR styles |

`StyleObject` fields: `fg`, `bg`, `corner`, `dot`, `ecc`, `fill`, `g2`, `rot`, `gc`, `frame`, `fc`, `fl` (and `d` for the encoded content when embedded in a share link).

### URL parameters
| Fragment | Effect |
|---|---|
| `#qr=<base64>` | Restores a shared QR style + content and opens the QR tab |

GitHub repository: <https://github.com/TajkirHossen-14/LinkVerse>

- `text` — the short link or the encoded value
- `extra` — the destination URL, or the export format (`PNG` / `SVG` / `PDF` / `batch`)
- `at` — epoch milliseconds

---

## 4. Features not yet implemented

- **Click analytics** for short links (would require a backend or an authenticated shortener account)
- **Framed SVG export** — frames are a raster composition, so SVG exports the bare code (PNG/PDF carry the frame)
- **Live camera scanning** — decode currently works from uploaded images only, not a webcam stream
- **Barcode style presets** — presets cover QR styling only
- **Batch alias support** — batch shortening uses auto-generated slugs
- **Installable PWA** — a web app manifest would allow add-to-home-screen alongside the existing service worker

---

## 5. Recommended next steps

1. Add a `manifest.webmanifest` to make the cached app installable as a PWA.
2. Extend decoding to a live camera feed using `getUserMedia` plus the existing `jsQR` loop.
3. Reimplement frames as SVG groups so vector exports can carry them too.
4. Add a preset system for barcodes (format, colours, dimensions).
5. Add drag-and-drop onto the decode block and the logo upload.

---

## 6. Project structure

```
index.html          Single page: navbar, hero, workspace, how-it-works, features, FAQ, footer
favicon.svg         Brand mark, also used as the site favicon
sw.js               Service worker: offline caching for the shell + vendor libraries
css/style.css       Design tokens, components, responsive breakpoints, reduced-motion rules
js/app.js           Theme, unfold animation, tabs, shortener, QR, barcode, decode,
                    presets, share links, history, batch/ZIP, FAQ
README.md
```

### Third-party libraries (all via jsDelivr CDN)
- `qr-code-styling@1.6.0-rc.1` — QR rendering, gradients, PNG/SVG export
- `jsbarcode@3.11.6` — barcode rendering
- `jspdf@2.5.1` — PDF export (single and batch)
- `jszip@3.10.1` — batch ZIP archives
- `jsqr@1.4.0` — QR image decoding
- Font Awesome 6.4.0 — icons
- Google Fonts — Space Grotesk, Inter, JetBrains Mono

---

## 7. Verification performed

- Console capture on `index.html`: **no errors, no warnings**
- Rendered and visually confirmed: full desktop page, dark mode with a live QR preview, EAN-13 barcode with format auto-validation, open batch panel, expanded FAQ item
- Mobile (390 px) confirmed: hamburger collapse, open dropdown menu, vertically stacked tabs/cards/footer, no horizontal overflow
- Theme icon verified in **both** states via a DOM probe: `theme=dark → fa-moon`, light → `fa-sun`
- Mobile menu verified to contain the relocated theme + GitHub buttons, with only the hamburger left in the navbar
- Mobile menu transition measured across the animation (H=1 → 193 → 201 → 202, opacity 0 → 0.52 → 0.96 → 1.00), confirming a real ease rather than a snap
- **Decode verified by round trip:** a QR was generated in-page, re-read with `jsQR`, and the decoded string matched the original exactly
- **Batch + ZIP verified end-to-end:** 2-link batch in PDF mode produced 2 rows and a `linkverse-batch-<date>.zip` download
- **History exports verified:** both `linkverse-history-<date>.csv` and `.json` were produced
- **Share link verified by round trip:** a crafted `#qr=` hash restored all seven settings (data, colour, fill, rotation, frame, label) and auto-opened the QR tab
- Presets, gradient rendering and the framed “SCAN ME” preview confirmed visually; QR panel re-checked at 390 px for overflow

---

## 8. Deployment

To publish LinkVerse, open the **Publish tab** and deploy with one click. It is a purely static site — no build step or environment variables are required.

**Note on the service worker:** `sw.js` registers only over `http(s)`, so offline caching activates on the deployed site (or any local server), not when opening `index.html` directly from the filesystem. It is a progressive enhancement — registration failures are swallowed and the app works normally without it.
