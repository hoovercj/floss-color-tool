# Floss Color Tool

A free, ad-free web app for cross-stitchers and embroiderers: <https://www.codyhoover.com/floss-color-tool/>

- **Browse** 12 thread lines (DMC, Anchor, Madeira, Cosmo, Sullivans, Presencia, J&P Coats, Weeks Dye Works, Classic Colorworks, The Gentle Art, DMC Light Effects, Kreinik), comparing any brand against any other (CIEDE2000). Expanded rows show ranked matches in the brands you choose.
- **My stash**: track the floss you own and match against only what you have.
- **Palette**: paste a pattern's floss list to convert it to another brand or your stash, spot near-duplicates, share it as a link, and get a shopping list of what you're missing.
- **Compare** up to 8 threads side by side with a ΔE matrix.
- **From image**: extract a palette from a photo (processed on-device, never uploaded).

There's no backend, no tracking and no cookies. User data lives in the browser's `localStorage` and can be backed up or restored as JSON.

## Development

```sh
npm install
npm run dev        # http://localhost:5173/floss-color-tool/
npm test           # Vitest
npm run build      # type-check + production build to dist/
npm run deploy     # build and publish dist/ to the gh-pages branch
```

## Project layout

| Path | What lives there |
| --- | --- |
| `src/data/threads/*.csv` | Thread colors per brand: `code,name,hex[,type]`. Variegated threads list hex stops separated by `\|`. |
| `src/data/brands.ts` | Brand registry, including where each brand's data came from. |
| `src/lib/color.ts` | sRGB ↔ Lab conversion and CIEDE2000. |
| `src/lib/matching.ts` | Exact nearest-color search (pruned by lightness, so it's fast enough to run for every row). |
| `src/lib/palette-codec.ts` | Parses pasted lists like `310 321x2 Anchor 403` and encodes share links. |
| `src/state/` | Persisted user data (stash, favorites, palettes, settings) and backups. |
| `src/lib/retail.ts`, `src/config.ts` | Affiliate links and support links (all off until configured). |

### Adding a brand

1. Add `src/data/threads/<brand-id>.csv`.
2. Register the brand in `src/data/brands.ts`, recording the data source and license.

The brand gets a URL (`/<brand-id>`), matching, palette parsing and stash support automatically.

## Monetization (no ads, no tracking)

Everything is opt-in in `src/config.ts`:

- `support.kofiUrl` / `support.githubSponsorsUrl`: tip-jar links in the header and About page.
- `contactEmail`: shown on the About page for color corrections.
- `affiliates.amazon.<region>`: Amazon Associates tracking IDs for US, CA, UK and DE. Use a different ID per placement (`row`, `compare`, `palette`, `shopping-list`) to measure what converts, without on-site analytics.
- `affiliates.awin`: Awin publisher ID and DMC US merchant ID for DMC.com links. The program is for US-based affiliates only.
- `src/data/retail/amazon-asins.json`: `thread key → ASIN` map per region. Mapped items link straight to the product and can be added to an Amazon cart in one click from the shopping list; unmapped items fall back to an Amazon search. It currently covers most DMC stranded colors (and some Light Effects) in each store, collected from single-skein Amazon listings in December 2026. Listings change, so spot-check it from time to time.

Links are plain `<a rel="sponsored">` links with inline "Affiliate links*" labels, and the About page has the disclosures. No affiliate scripts are loaded, so the site still sets no cookies.
