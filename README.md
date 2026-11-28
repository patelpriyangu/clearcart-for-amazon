<div align="center">
  <img src="assets/logo.png" width="160" alt="ClearCart logo">
  <h1>ClearCart for Amazon</h1>
  <p><strong>See the products. Understand the filters.</strong></p>
  <p>A free, open-source Chrome and Firefox extension for clearer Amazon and Walmart search results.</p>
</div>

## Features

- Hide sponsored results by default, with a switch to show them again.
- Filter unusual brand patterns using conservative, local rules.
- Filter extreme list-price comparisons: a list price at least **4×** the current price.
- See a reason bar for every hidden result and select **Show listing** to restore it.
- Keep chosen brands visible through the brand filter.
- Recheck results loaded while scrolling or replaced by the storefront.
- No accounts, subscriptions, trial expiry, tracking, analytics, remote code, or runtime dependencies.

### What the rules can tell you

The brand rule looks for an explicitly identified, all-caps name of 5–14 letters with fewer than 20% vowels (including Y), or an all-caps name with a keyword-heavy title. A name inferred from the first title word always needs the title signal as well. Known brands in the small built-in safeguard list, and names you add, skip the brand rule. Unknown brands, missing brands, and capitals alone are not sufficient.

Keyword signals include phrases such as “2026 Upgraded” and “for Men Women Kids”, or a title longer than 220 characters. These are **heuristics, not evidence that a brand is fake or a product is junk**. The built-in brand list is intentionally small; it is not an authoritative database.

The price rule compares the displayed current price with the displayed crossed-out/list price on the same result card. A ratio of 4 or more gets the qualified explanation “discount may be misleading”. A legitimate clearance sale may also match. Unreadable prices, recognized price ranges, and mismatched currency symbols skip this check.

ClearCart cannot establish a seller's supply chain, identify dropshipping, prove counterfeit products or fake reviews, or determine a product's actual historical selling price. It does not use title or seller-name patterns as proof of these claims. Every filter can be turned off independently.

## Storefront coverage

Filtering runs on **Amazon search pages** (`/s`, `/s/…`, `/gp/search`) and **Walmart US search/browse pages** (`/search`, `/browse/…`). It leaves product, cart, checkout, and account pages alone. An unfamiliar card structure is left visible.

- Amazon host access retains the original 18 regional domains, including **Amazon.in**.
- English Amazon sponsored labels are recognized. Other-language ad labels are not comprehensively supported. Common Indian, English, and comma-decimal price formats are parsed.
- Walmart support targets **www.walmart.com**, using semantic product-card/title/price attributes. Other Walmart regional sites are not included.
- Selectors were checked against live Amazon.in and Walmart US markup during development. This is not a guarantee across every category, locale, or future storefront redesign. Fixture-based integration tests cover both layouts; a full installed-extension check on Firefox remains a release check.

## Install in Chrome / Chromium

1. Extract the extension ZIP into a folder.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the folder containing `manifest.json`.
5. Reload any open Amazon/Walmart search tabs.

An update requests Walmart host access in addition to the existing Amazon sites. Grant access only to the storefronts where you want filtering. A downloaded unsigned `.crx` is not used.

## Test in Firefox 142+

1. Extract the same ZIP.
2. Open `about:debugging#/runtime/this-firefox`.
3. Select **Load Temporary Add-on** and choose `manifest.json`.
4. Grant the extension site access to Amazon/Walmart if Firefox asks, then reload a search tab.

Temporary add-ons are removed when Firefox restarts. Permanent distribution requires Mozilla signing; this repository does not contain a signed Firefox release or claim an AMO listing. The similarly named Firefox add-on by another developer is a separate project.

## Controls

Open the extension popup:

- **View sponsored:** disables sponsored-placement filtering. Brand and price rules still apply.
- **Filter unusual brand patterns:** enables or disables the brand/title rule.
- **Filter extreme list prices:** enables or disables the price comparison rule.
- **Brands to keep visible:** comma-separated names, saved with **Save brands**. Matching ignores case and repeated spaces. These skip only the brand rule.

All three filters are enabled by default (`View sponsored` is off). A **Show listing** choice lasts for that result on the current page. Recycled cards representing a different product are rechecked. Changing preferences resets page reveals and applies the new settings without a reload.

## Privacy

All filtering happens in the content script. There are no fetch requests, servers, license checks, analytics, or third-party scripts. The only extension API permission is `storage`, plus storefront host access.

New preferences, including trusted brands, use **local** extension storage and are not synced. On upgrade, the old `showSponsored` boolean is read from Chrome/Firefox sync storage once and migrated into local settings; the extension no longer writes preferences to sync. No browsing history, product information, or prices are stored. Existing legacy sync data is left intact.

## Development and validation

Runtime: plain JavaScript, HTML, CSS, and bundled icons. No build step or third-party runtime dependency.

```text
rules.js          Pure brand, price, and sponsored rules
settings.js       Local preferences and legacy-toggle migration
content.js        Storefront extraction, reason bars, live rescanning
popup.*           Filter controls and trusted-brand editing
manifest.json     MV3 Chrome + Firefox configuration
scripts/package.py  Reproducible ZIP packaging
```

Test dependencies are for development only and are excluded from the extension ZIP:

```bash
npm ci
npm run check
npm test
python3 scripts/package.py /path/to/clearcart-for-amazon-v1.1.0.zip
```

Tests exercise price formats, unknown/known/trusted brands, independent switches, dynamic/removal/recycled cards, reveal persistence, full-width ads, Chrome callback and Firefox promise storage APIs, migration, save failures, and non-search pages. DOM integration tests use fixtures based on observed layouts and mocked extension APIs; they do not replace installing the extension in each browser.

For a release, run Mozilla's `web-ext lint`, install in both target browsers, and verify storefront host access plus search-page behavior. Reload the extension and storefront tabs after code changes.

## Reporting a missed or incorrectly hidden result

Include the storefront domain, selected filter settings, and a redacted screenshot or DOM snippet. Do not include account details, addresses, order information, or authentication tokens.

## License and independence

MIT licensed; see [LICENSE](LICENSE). This implementation is original and does not reuse code from the unrelated similarly named Firefox extension.

ClearCart is independent of Amazon, Walmart, and other ClearCart projects. All third-party names and trademarks belong to their respective owners. Storefront page changes may temporarily affect filtering.
