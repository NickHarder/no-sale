# Privacy Policy — No Sale

**Last updated:** December 30, 2026

**Nothing leaves your browser.** No Sale is a local-only Chrome extension that hides "was" prices, percentage-off labels, deal badges, and urgency lines on supported shopping sites so you can judge each price on its own.

## Permissions and Supported Sites

No Sale requests only the `storage` permission and injects content scripts exclusively on six US shopping sites (as declared in [`src/manifest.json`](src/manifest.json)):

- `https://www.amazon.com/*`
- `https://www.walmart.com/*`
- `https://www.target.com/*`
- `https://www.bestbuy.com/*`
- `https://www.ebay.com/*`
- `https://www.etsy.com/*`

No Sale does not run on any other websites and requests no host permissions outside these six domains.

## Data Processed on the Page

When you visit one of the supported shopping sites, No Sale runs locally inside your browser to:

- Hide sale framing (struck-through "was" / list prices, percentage-off callouts, "You save" lines, and deal badges) via stylesheets and DOM rules.
- Hide urgency/pressure lines (such as "Only 3 left in stock" or "Selling fast") according to your popup setting.
- Remove sale-framing text from screen-reader price announcements.
- On Amazon product pages, compare the displayed price with the lowest new offer already present in Amazon's "Other sellers on Amazon" box to indicate when another seller is cheaper—without making any network requests.

Page content is processed strictly in memory on your device and is never stored or transmitted.

## Data Stored Locally

No Sale uses `chrome.storage.local` solely on your device to store:

- **Your preferences:** whether the global switch is on or off, which supported shops you turned off individually, and your setting for hurry-up/urgency lines.
- **Basic local counters:** when the switch was last turned off, how many times and for how long at most it was turned off, the number of pages changed, and on Amazon the counts of searches and product pages opened from a search.

No Sale **never** stores URLs, search queries, product names, prices, browsing history, or personally identifiable information.

## No Collection, Transmission, Analytics, or Sale of Data

- **Zero accounts or sign-ins.**
- **Zero analytics, telemetry, or tracking.**
- **Zero network requests or external servers.**
- **Zero sharing or sale of user data** to retailers, advertisers, data brokers, or any third party.

## Deleting Your Data

All stored preferences and counters live exclusively in Chrome's local extension storage on your device. Removing No Sale from Chrome immediately deletes everything it stored.

## Contact

If you have questions about this privacy policy or want to report an issue, contact `me@nickharder.dev` or open an issue at [https://github.com/NickHarder/no-sale/issues](https://github.com/NickHarder/no-sale/issues).
