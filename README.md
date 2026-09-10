<div align="center">
  <img src="assets/logo.png" width="160" alt="ClearCart logo">
  <h1>ClearCart for Amazon</h1>
  <p><strong>See the products—not the promotions.</strong></p>
  <p>A lightweight Chrome extension that hides sponsored Amazon listings while keeping organic shopping results easy to browse.</p>

  ![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-0f9d58)
  ![License: MIT](https://img.shields.io/badge/License-MIT-0b7285)
  ![No tracking](https://img.shields.io/badge/Tracking-none-143d59)
</div>

## Why ClearCart?

Sponsored listings can make it harder to compare organic search results. ClearCart identifies Amazon's sponsored labels—including “View Sponsored information” and “Leave ad feedback”—and hides the nearest product-result container.

Use the extension popup to show sponsored products again at any time. Your preference is saved with Chrome sync.

## Features

- Hides sponsored product results by default
- One-click **View sponsored** switch
- Updates instantly without reloading the page
- Detects dynamically loaded results while scrolling
- Supports major Amazon regional domains
- No analytics, tracking, ads, or remote code
- Requests only the `storage` permission

## Install from a release

1. Download the latest `clearcart-for-amazon-vX.Y.Z.zip` from [GitHub Releases](../../releases).
2. Extract the ZIP file.
3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode**.
5. Select **Load unpacked** and choose the extracted folder.

Chrome does not normally install unsigned `.crx` files downloaded outside the Chrome Web Store, so releases use a transparent ZIP of the extension source.

## Install from source

```bash
git clone https://github.com/patelpriyangu/clearcart-for-amazon.git
```

Then load the cloned directory from `chrome://extensions` using **Load unpacked**.

## How it works

The content script looks for Amazon's semantic result containers and explicit sponsored/ad-feedback signals. Matching containers receive a CSS class that hides them. This is reversible: enabling **View sponsored** removes the class immediately.

A `MutationObserver` rescans after Amazon loads new results, so the filter continues working during infinite scrolling and client-side navigation.

## Privacy

ClearCart does not collect, transmit, or sell data. It stores one boolean setting—whether sponsored products should be visible—using `chrome.storage.sync`. All filtering happens locally in the browser.

## Development

The project uses plain HTML, CSS, and JavaScript with no build step or third-party runtime dependencies.

```text
assets/       Extension icons and project logo
content.js    Sponsored-result detection and filtering
popup.html    Extension popup
popup.css     Popup styling
popup.js      Preference and support-link behavior
manifest.json Manifest V3 configuration
```

After changing files, select the reload button for ClearCart on `chrome://extensions`, then reload the Amazon tab.

## Contributing

Bug reports and pull requests are welcome. When reporting a missed sponsored placement, include the Amazon domain and a redacted DOM snippet or screenshot if possible.

## Disclaimer

ClearCart is an independent open-source project. It is not affiliated with, endorsed by, or sponsored by Amazon. Amazon and related marks belong to their respective owners. Amazon may change its page structure, which can temporarily affect filtering.

## License

Released under the [MIT License](LICENSE).
