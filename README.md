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
- Export as **PNG, SVG and PDF** (PDF is a branded A4 sheet with the encoded URL printed above the code)

### Barcodes (`JsBarcode`)
- Formats: **Code128, Code39, EAN-13, EAN-8, UPC-A, ITF, Codabar**
- Per-format hint text and **live validation** — invalid values produce an explanatory message instead of a broken image
- Switching format auto-substitutes a valid sample value when the current value can't be encoded
- Bar color, background, bar width (1–5), height (40–220), optional value text
- Export as **SVG** (vector) and **PNG** (rasterized at 3× for print quality)

### History & batch
- Last 15 generations stored in `localStorage` under `linkverse.history`, deduplicated
- Each entry offers copy and "reuse" (loads it back into the matching editor)
- **Batch mode:** up to 25 links at once → short links (throttled 350 ms between calls), QR PNGs, or Code128 barcode PNGs, each with a thumbnail and download link, plus "Copy results"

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

GitHub repository: <https://github.com/TajkirHossen-14/LinkVerse>

- `text` — the short link or the encoded value
- `extra` — the destination URL, or the export format (`PNG` / `SVG` / `PDF` / `batch`)
- `at` — epoch milliseconds

---

## 4. Features not yet implemented

- **Click analytics** for short links (would require a backend or an authenticated shortener account)
- **QR gradient fills and custom frames** — `qr-code-styling` supports gradients; only solid colors are exposed today
- **Batch ZIP download** — batch results download one file at a time (no JSZip bundle yet)
- **Batch PDF / SVG output** — batch currently emits PNG only
- **Scan-back / decode** — reading an uploaded QR image back into text
- **Shareable preset links** — encoding QR style settings into the URL hash
- **Export history** as CSV/JSON

---

## 5. Recommended next steps

1. Add **JSZip** so batch runs download as a single archive.
2. Expose the gradient options of `qr-code-styling` (linear/radial for dots and corners).
3. Persist QR/barcode style presets in `localStorage` and add a preset switcher.
4. Add `jsQR` for decoding uploaded QR images back to text.
5. Consider a service worker for offline use — the QR and barcode tools work fully offline once the CDN libraries are cached.

---

## 6. Project structure

```
index.html          Single page: navbar, hero, workspace, how-it-works, features, FAQ, footer
favicon.svg         Brand mark, also used as the site favicon
css/style.css       Design tokens, components, responsive breakpoints, reduced-motion rules
js/app.js           Theme, unfold animation, tabs, shortener, QR, barcode, history, batch, FAQ
README.md
```

### Third-party libraries (all via jsDelivr CDN)
- `qr-code-styling@1.6.0-rc.1` — QR rendering and PNG/SVG export
- `jsbarcode@3.11.6` — barcode rendering
- `jspdf@2.5.1` — QR PDF export
- Font Awesome 6.4.0 — icons
- Google Fonts — Space Grotesk, Inter, JetBrains Mono

---

## 7. Verification performed

- Console capture on `index.html`: **no errors, no warnings**
- Rendered and visually confirmed: full desktop page, dark mode with a live QR preview, EAN-13 barcode with format auto-validation, open batch panel, expanded FAQ item
- Mobile (390 px) confirmed: hamburger collapse, open dropdown menu, vertically stacked tabs/cards/footer, no horizontal overflow
- Theme icon verified in **both** states via a DOM probe: `theme=dark → fa-moon`, light → `fa-sun`
- Mobile menu verified to contain the relocated theme + GitHub buttons, with only the hamburger left in the navbar

---

## 8. Deployment

To publish LinkVerse, open the **Publish tab** and deploy with one click. It is a purely static site — no build step or environment variables are required.
