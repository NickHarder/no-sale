// @vitest-environment happy-dom
/**
 * The pressure lines (`src/urgency-rules.ts`): the lines shops write to hurry a decision go, on
 * every shop; true news, names, prices, delivery cut-offs and anything a shopper acts on stay.
 */
import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRESSURE_SETTINGS,
  markPressureChoice,
  type PressureSettings,
  pressureSettingsFrom,
} from "../src/pressure-settings.ts";
import { pricePaidSelectorForShop, stylesheetRulesForShop } from "../src/shop-rules.ts";
import { SHOPS } from "../src/shops.ts";
import {
  LOW_STOCK_RULE,
  URGENCY_ATTRIBUTE,
  URGENCY_RULE,
  urgencyElements,
  urgencyKindOf,
} from "../src/urgency-rules.ts";

/** Lines the shops write to hurry a shopper, each with the kind it must be read as. */
const PRESSURE_LINES: readonly (readonly [string, string])[] = [
  ["Only 3 left in stock - order soon.", "low-stock"],
  ["Only 1 left in stock (more on the way).", "low-stock"],
  ["Only 2 left", "low-stock"],
  ["Hurry! Only 4 left", "low-stock"],
  ["Only 1 left and in 3 carts", "low-stock"],
  ["1K+ bought in past month", "bought-recently"],
  ["50+ bought in past week", "bought-recently"],
  ["1,000+ bought since yesterday", "bought-recently"],
  ["In demand. 12 people bought this in the last 24 hours.", "bought-recently"],
  ["23 sold in last 24 hours", "bought-recently"],
  ["1,234 sold", "sold-count"],
  ["67% claimed", "sold-count"],
  ["In 20+ carts", "in-carts"],
  ["In 3 people's carts", "in-carts"],
  ["12 watchers", "watching-now"],
  ["15 people are viewing this", "watching-now"],
  ["8 watched in the last 24 hours", "watching-now"],
  ["Selling fast", "hurry-words"],
  ["Almost gone!", "hurry-words"],
  ["Popular now", "hurry-words"],
  ["Low stock", "hurry-words"],
  ["Ends in 04:12:33", "deal-ends"],
  ["Deal ends in 2h 15m", "deal-ends"],
  ["Ends in 11 minutes", "deal-ends"],
  ["Only 2 left at Springfield", "low-stock"],
  ["09 hours : 37 minutes : 29 seconds", "deal-ends"],
  ["09hours:37minutes:29seconds", "deal-ends"],
  ["03:days11:hours31:mins07secs", "deal-ends"],
  ["Weekly Flash Deals end in", "deal-ends"],
  ["Hurry! Today's Deals end in 11 hours 31 minutes 18 seconds", "deal-ends"],
  ["10k+ bought in last month", "bought-recently"],
  ["4 sold today", "sold-count"],
  ["People want this. 263 people are watching this.", "watching-now"],
];

/** Lines that are not pressure and must stay. */
const LINES_THAT_STAY: readonly string[] = [
  "30 seconds",
  "Boils in 90 seconds",
  "Ready in 1 hour 20 minutes",
  "How our deals end",
  "In Stock",
  "Currently unavailable.",
  "Only Natural Pet Grain Free Dog Food",
  "Order within 3 hrs 20 mins",
  "FREE delivery Tuesday, December 23",
  "Only $19.99",
  "Best seller",
  "Amazon's Choice",
  "4.5 out of 5 stars",
  "1,234 ratings",
  "Save up to 15% when you buy more",
  "",
];

describe("the pressure lines", () => {
  it("reads each line shops write to hurry a shopper as pressure, of its kind", () => {
    for (const [line, kind] of PRESSURE_LINES) {
      expect(urgencyKindOf(line), line).toBe(kind);
    }
  });

  it("refuses a hostile line of digits at once, on every pattern", () => {
    for (const start of ["Deal ends in ", "Only ", "", "in ", "Only 1 left at "]) {
      for (const filler of ["1", "1,", "1 ", "1:", ". "]) {
        const hostileLine = `${start}${filler.repeat(90)}`.slice(0, 89).concat("x");
        const startedAt = performance.now();
        urgencyKindOf(hostileLine);
        expect(performance.now() - startedAt, hostileLine).toBeLessThan(50);
      }
    }
  });

  it("leaves a product's name and a review alone, though they read as pressure", () => {
    const page = new DOMParser().parseFromString(
      `<h1 id="title"><span id="productTitle">Last Chance</span></h1>
       <span data-automation-id="product-title">Hurry Up!</span>
       <div data-hook="review-body"><span>Almost gone!</span></div>
       <p>Almost gone!</p>`,
      "text/html",
    );
    const lines = urgencyElements(page, pricePaidSelectorForShop("walmart"));
    expect(lines.map((line) => line.element.tagName)).toEqual(["P"]);
  });

  it("leaves true news, names, prices, delivery cut-offs and badges alone", () => {
    for (const line of LINES_THAT_STAY) {
      expect(urgencyKindOf(line), line).toBeNull();
    }
  });

  it("marks the line in a page and never the price paid, a link or a button", () => {
    const page = new DOMParser().parseFromString(
      `<div id="availability"><span class="a-color-price">Only 3 left in stock - order soon.</span></div>
       <div id="social"><span>1K+ bought in past month</span></div>
       <div id="price"><span class="priceToPay">$24.99</span> <span>Selling fast</span></div>
       <a href="/cart"><span>Only 2 left</span></a>
       <button>Selling fast</button>
       <span id="stock">In Stock</span>`,
      "text/html",
    );
    const marked = urgencyElements(page, pricePaidSelectorForShop("amazon")).map(
      (line) => line.element,
    );
    const markedWords = marked.map((element) => element.textContent?.trim());
    expect(markedWords).toContain("Only 3 left in stock - order soon.");
    expect(markedWords).toContain("1K+ bought in past month");
    expect(markedWords).toContain("Selling fast");
    expect(marked.some((element) => element.closest("a, button") !== null)).toBe(false);
    expect(marked.some((element) => element.querySelector(".priceToPay") !== null)).toBe(false);
    expect(markedWords).not.toContain("In Stock");
  });

  it("is hidden by every shop's stylesheet, and only while the switch is on", () => {
    for (const shop of SHOPS) {
      expect(stylesheetRulesForShop(shop), shop).toContain(URGENCY_RULE);
      expect(stylesheetRulesForShop(shop), shop).toContain(LOW_STOCK_RULE);
    }
    expect(URGENCY_RULE.selector).toContain(":not([data-no-sale-off])");
    expect(LOW_STOCK_RULE.selector).toContain(":not([data-no-sale-off])");
  });

  it("follows the shopper's choice: all hidden, low stock kept, or every line kept", () => {
    // A fresh page for each choice: happy-dom keeps selector matches across an attribute change.
    const hiddenUnder = (settings: PressureSettings): boolean[] => {
      const page = new DOMParser().parseFromString(
        `<span id="low">Only 1 left in stock</span><span id="bought">1K+ bought in past month</span>`,
        "text/html",
      );
      markPressureChoice(page.documentElement, settings);
      for (const line of urgencyElements(page, pricePaidSelectorForShop("amazon"))) {
        line.element.setAttribute(URGENCY_ATTRIBUTE, line.kind);
      }
      return ["low", "bought"].map((elementId) => {
        const element = page.getElementById(elementId);
        return [URGENCY_RULE, LOW_STOCK_RULE].some(
          (rule) => element?.closest(rule.selector) != null,
        );
      });
    };
    expect(hiddenUnder(pressureSettingsFrom(undefined))).toEqual([true, true]);
    expect(hiddenUnder({ hidesPressure: true, hidesLowStock: false })).toEqual([false, true]);
    expect(hiddenUnder({ hidesPressure: false, hidesLowStock: true })).toEqual([false, false]);
  });

  it("reads a stored choice it cannot read as the default, every line hidden", () => {
    expect(pressureSettingsFrom({ hidesPressure: "no" })).toEqual(DEFAULT_PRESSURE_SETTINGS);
    expect(pressureSettingsFrom({ hidesPressure: true, hidesLowStock: false })).toEqual({
      hidesPressure: true,
      hidesLowStock: false,
    });
  });
});
