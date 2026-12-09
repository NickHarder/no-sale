/**
 * Save Amazon search pages and the product pages of their sale results, signed out, for the audit's
 * evidence and as the raw material of the saved-page test cases.
 *
 * For each search term it saves the search page, then the first few product pages whose card shows
 * a struck-through price (sponsored cards left out), and writes `index.json` with each page's
 * address, title, whether Amazon served a robot check instead, and how many struck-through prices it
 * shows. It uses no stealth: a robot check is reported, never worked around, and then the owner
 * saves the pages from their own Chrome. The pages are raw: trim them before any goes in `tests/`.
 *
 * A product page with no sale is saved by its address: an argument that starts with
 * `https://www.amazon.com/dp/` is saved as it is, as the next `product-<n>.html`.
 *
 * Run: `node tools/save-amazon-pages.ts <output folder> <search term or product address> [...]`
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

/** How many sale results of each search to open. */
const PRODUCTS_PER_SEARCH = 3;

/** How long to let a page settle after its HTML has arrived, in milliseconds. */
const SETTLE_MILLISECONDS = 2500;

/** An argument that starts with this is a product page to save as it is, not a search term. */
const PRODUCT_ADDRESS_PREFIX = "https://www.amazon.com/dp/";

/** The selector of a struck-through price, in a product's price block or on a card. */
const STRUCK_PRICE_SELECTOR = ".a-text-price[data-a-strike='true']";

/** One saved page, as `index.json` lists it. */
interface SavedPage {
  readonly fileName: string;
  readonly address: string;
  readonly httpStatus: number | null;
  readonly title: string;
  readonly isRobotCheck: boolean;
  readonly struckPriceCount: number;
}

/** Thrown when the command line names no output folder or no search term. */
class MissingArgumentError extends Error {
  override readonly name = "MissingArgumentError";
}

/** Say whether Amazon served its robot check instead of the page asked for. */
async function isRobotCheck(page: Page): Promise<boolean> {
  const captchaFormCount = await page.locator("form[action*='validateCaptcha']").count();
  const title = await page.title();
  const looksLikeRobotCheck = captchaFormCount > 0 || /robot check|sorry/i.test(title);
  return looksLikeRobotCheck;
}

/** Open an address, let it settle, write its HTML to the folder and describe it. */
async function savePage(
  page: Page,
  address: string,
  outputFolder: string,
  fileName: string,
): Promise<SavedPage> {
  const response = await page.goto(address, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(SETTLE_MILLISECONDS);
  writeFileSync(join(outputFolder, fileName), await page.content());
  const savedPage: SavedPage = {
    fileName,
    address,
    httpStatus: response === null ? null : response.status(),
    title: (await page.title()).slice(0, 90),
    isRobotCheck: await isRobotCheck(page),
    struckPriceCount: await page.locator(STRUCK_PRICE_SELECTOR).count(),
  };
  return savedPage;
}

/** Return the product addresses of the search page's unsponsored cards that show a sale. */
async function saleProductAddresses(page: Page): Promise<string[]> {
  const cards = page.locator("div[data-component-type='s-search-result']");
  const cardCount = await cards.count();
  const addresses: string[] = [];
  for (let cardIndex = 0; cardIndex < cardCount; cardIndex += 1) {
    const card = cards.nth(cardIndex);
    const showsASale = (await card.locator(STRUCK_PRICE_SELECTOR).count()) > 0;
    const isSponsored =
      (await card.locator(".puis-sponsored-label-text, .s-sponsored-label-text").count()) > 0;
    const productId = await card.getAttribute("data-asin");
    if (showsASale && !isSponsored && productId !== null && productId.length > 0) {
      addresses.push(`https://www.amazon.com/dp/${productId}`);
    }
  }
  return addresses;
}

/** Save each search page and its first sale results, then write the index of what was saved. */
async function main(): Promise<void> {
  const [outputFolder, ...searchTerms] = process.argv.slice(2);
  if (outputFolder === undefined || searchTerms.length === 0) {
    throw new MissingArgumentError(
      "Name a folder and a search term: node tools/save-amazon-pages.ts <folder> <term> [<term> ...]",
    );
  }
  const browser = await chromium.launch();
  const context = await browser.newContext({ locale: "en-US", timezoneId: "America/Chicago" });
  const page = await context.newPage();
  const savedPages: SavedPage[] = [];
  let productCount = 0;
  for (const [searchIndex, searchTerm] of searchTerms.entries()) {
    if (searchTerm.startsWith(PRODUCT_ADDRESS_PREFIX)) {
      productCount += 1;
      savedPages.push(
        await savePage(page, searchTerm, outputFolder, `product-${productCount}.html`),
      );
      continue;
    }
    const searchAddress = `https://www.amazon.com/s?k=${encodeURIComponent(searchTerm)}`;
    const searchPage = await savePage(
      page,
      searchAddress,
      outputFolder,
      `search-${searchIndex + 1}.html`,
    );
    savedPages.push(searchPage);
    if (searchPage.isRobotCheck) {
      continue;
    }
    const productAddresses = await saleProductAddresses(page);
    for (const productAddress of productAddresses.slice(0, PRODUCTS_PER_SEARCH)) {
      productCount += 1;
      savedPages.push(
        await savePage(page, productAddress, outputFolder, `product-${productCount}.html`),
      );
    }
  }
  writeFileSync(join(outputFolder, "index.json"), JSON.stringify(savedPages, null, 2));
  console.log(JSON.stringify(savedPages, null, 2));
  await browser.close();
}

await main();
