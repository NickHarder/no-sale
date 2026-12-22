/**
 * The toolbar popup (the wireframes' SC-03): it asks the page in front which shop it is
 * (`shops-off.ts`), reads the switch, the shops turned off, the choice about pressure lines
 * (`pressure-settings.ts`) and the count from
 * `chrome.storage.local` as it opens, draws them, and writes the switch when the shopper turns it.
 * Open shop tabs follow the switch at once (the content script listens for it), so the live
 * region says what changed rather than asking for a reload. What it says comes from
 * `popup-view.ts`.
 */
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import { type PopupView, popupView } from "./popup-view.ts";
import {
  DEFAULT_PRESSURE_SETTINGS,
  PRESSURE_SETTINGS_KEY,
  type PressureSettings,
  pressureSettingsFrom,
} from "./pressure-settings.ts";
import {
  DEFAULT_SWITCH_STATE,
  SWITCH_STATE_KEY,
  type SwitchState,
  switchStateFrom,
  turnedOff,
  turnedOn,
} from "./settings.ts";
import { SHOP_DISPLAY_NAMES, SHOPS, type Shop } from "./shops.ts";
import { SHOPS_OFF_KEY, shopsOffFrom, WHICH_SHOP_QUESTION, withShop } from "./shops-off.ts";

/** Thrown when the popup's page lacks an element its script draws into. */
class PopupElementMissingError extends Error {
  override readonly name = "PopupElementMissingError";
}

/** Return the popup's element with this id, of the expected kind. */
function popupElement<ElementKind extends HTMLElement>(
  elementId: string,
  elementKind: new () => ElementKind,
): ElementKind {
  const element = document.getElementById(elementId);
  if (!(element instanceof elementKind)) {
    throw new PopupElementMissingError(`popup.html has no #${elementId}: rebuild the extension.`);
  }
  return element;
}

const switchControl = popupElement("switch", HTMLButtonElement);
const offForLine = popupElement("off-for", HTMLParagraphElement);
const errorLine = popupElement("error", HTMLParagraphElement);
const shopRow = popupElement("shop-row", HTMLDivElement);
const shopLabel = popupElement("shop-label", HTMLSpanElement);
const shopSwitch = popupElement("shop-switch", HTMLButtonElement);
const whereItWorksLine = popupElement("where-it-works", HTMLParagraphElement);
const countLine = popupElement("count", HTMLParagraphElement);
const switchSaidLine = popupElement("switch-said", HTMLParagraphElement);
const hidesPressureBox = popupElement("hides-pressure", HTMLInputElement);
const hidesLowStockBox = popupElement("hides-low-stock", HTMLInputElement);

/** Draw the choice about pressure lines: low stock can only be kept apart while the rest hide. */
function drawPressureSettings(settings: PressureSettings): void {
  hidesPressureBox.checked = settings.hidesPressure;
  hidesLowStockBox.checked = settings.hidesPressure && settings.hidesLowStock;
  hidesLowStockBox.disabled = !settings.hidesPressure;
}

/** Say that a choice could not be stored, where the shopper is looking. */
function sayNotSaved(stillText: string): void {
  switchSaidLine.textContent = "";
  errorLine.textContent = `Couldn't save. ${stillText}Try again.`;
  errorLine.hidden = false;
}

/** Store the choice the two boxes show, and draw it; on failure, draw the old one and say so. */
async function storePressureSettings(): Promise<void> {
  const settings: PressureSettings = {
    hidesPressure: hidesPressureBox.checked,
    hidesLowStock: hidesLowStockBox.checked,
  };
  try {
    await chrome.storage.local.set({ [PRESSURE_SETTINGS_KEY]: settings });
    currentPressureSettings = settings;
    errorLine.hidden = true;
  } catch (error: unknown) {
    console.error("No Sale could not store the choice about hurry-up lines:", error);
    sayNotSaved("");
  }
  drawPressureSettings(currentPressureSettings);
}

/** What the live region says once the switch is turned off: open shop tabs change at once. */
const TURNED_OFF_TEXT = "Discounts are showing now.";

/** What the live region says once the switch is turned on again. */
const TURNED_ON_TEXT = "Discounts are hidden again.";

/** The switch as last read or written, or null when it could not be read. */
let currentSwitchState: SwitchState | null = null;

/** The count as last read, or null when it could not be read. */
let currentPagesChangedCount: number | null = null;

/** The choice about pressure lines as last read or written. */
let currentPressureSettings: PressureSettings = DEFAULT_PRESSURE_SETTINGS;

/** The shop of the page in front, or null when it is not one No Sale works on. */
let currentShop: Shop | null = null;

/** The shops turned off one by one, as last read or written. */
let currentShopsOff: readonly Shop[] = [];

/** Draw one of the two switches. */
function drawSwitch(control: HTMLButtonElement, isOn: boolean): void {
  control.textContent = isOn ? "On" : "Off";
  control.setAttribute("aria-checked", String(isOn));
}

/** Draw a view into the popup. */
function draw(view: PopupView): void {
  drawSwitch(switchControl, view.isSwitchOn);
  shopRow.hidden = view.shopLabel === null;
  shopLabel.textContent = view.shopLabel ?? "";
  drawSwitch(shopSwitch, view.isOnForShop);
  whereItWorksLine.hidden = !view.showsWhereItWorks;
  switchControl.disabled = !view.isSwitchReadable;
  offForLine.textContent = view.offForText ?? "";
  offForLine.hidden = view.offForText === null;
  errorLine.textContent = view.errorText ?? "";
  errorLine.hidden = view.errorText === null;
  countLine.textContent = view.countText;
}

/** Draw the popup from what was last read or written. */
function drawCurrent(): void {
  draw(
    popupView(
      currentSwitchState,
      currentPagesChangedCount,
      Date.now(),
      currentShop,
      currentShopsOff,
    ),
  );
}

/** Store a new switch, then draw it and say what changed; on failure, keep the old one and say so. */
async function storeSwitch(nextSwitchState: SwitchState): Promise<void> {
  const previousSwitchState = currentSwitchState;
  try {
    await chrome.storage.local.set({ [SWITCH_STATE_KEY]: nextSwitchState });
    currentSwitchState = nextSwitchState;
    drawCurrent();
    switchSaidLine.textContent = nextSwitchState.isOn ? TURNED_ON_TEXT : TURNED_OFF_TEXT;
  } catch (error: unknown) {
    console.error("No Sale could not store its switch:", error);
    currentSwitchState = previousSwitchState;
    drawCurrent();
    sayNotSaved(`Still ${previousSwitchState?.isOn === false ? "off" : "on"}. `);
  }
}

/** Turn No Sale off or on for the shop in front, and say what changed. */
async function toggleShop(shop: Shop): Promise<void> {
  const isOnNow = currentShopsOff.includes(shop);
  const nextShopsOff = withShop(currentShopsOff, shop, isOnNow);
  try {
    await chrome.storage.local.set({ [SHOPS_OFF_KEY]: nextShopsOff });
    currentShopsOff = nextShopsOff;
    drawCurrent();
    const showingOrHidden = isOnNow ? "hidden again" : "showing now";
    switchSaidLine.textContent = `Discounts are ${showingOrHidden} on ${SHOP_DISPLAY_NAMES[shop]}.`;
  } catch (error: unknown) {
    console.error("No Sale could not store the shops turned off:", error);
    drawCurrent();
    sayNotSaved(`Still ${isOnNow ? "off" : "on"}. `);
  }
}

/** Ask the page in front which shop it is; any page but a shop's has no one to answer. */
async function shopInFront(): Promise<Shop | null> {
  try {
    const [tabInFront] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabInFront?.id === undefined) {
      return null;
    }
    const answer: unknown = await chrome.tabs.sendMessage(tabInFront.id, WHICH_SHOP_QUESTION);
    return SHOPS.find((shop) => shop === answer) ?? null;
  } catch {
    // Chrome refuses the message when No Sale does not run on the page: that is the answer.
    return null;
  }
}

/** Turn the switch the other way. */
async function toggleSwitch(): Promise<void> {
  const switchState = currentSwitchState ?? DEFAULT_SWITCH_STATE;
  const nowMilliseconds = Date.now();
  const nextSwitchState = switchState.isOn
    ? turnedOff(switchState, nowMilliseconds)
    : turnedOn(switchState, nowMilliseconds);
  await storeSwitch(nextSwitchState);
}

/** Read the switch and the count, and draw them. */
async function openPopup(): Promise<void> {
  currentShop = await shopInFront();
  const stored = await chrome.storage.local.get([
    SWITCH_STATE_KEY,
    SHOPS_OFF_KEY,
    PAGES_CHANGED_COUNT_KEY,
    PRESSURE_SETTINGS_KEY,
  ]);
  currentPressureSettings = pressureSettingsFrom(stored[PRESSURE_SETTINGS_KEY]);
  drawPressureSettings(currentPressureSettings);
  currentShopsOff = shopsOffFrom(stored[SHOPS_OFF_KEY]);
  currentSwitchState = switchStateFrom(stored[SWITCH_STATE_KEY]);
  currentPagesChangedCount = pagesChangedCountFrom(stored[PAGES_CHANGED_COUNT_KEY]);
  drawCurrent();
}

switchControl.addEventListener("click", () => {
  void toggleSwitch();
});
shopSwitch.addEventListener("click", () => {
  if (currentShop !== null) {
    void toggleShop(currentShop);
  }
});
for (const box of [hidesPressureBox, hidesLowStockBox]) {
  box.addEventListener("change", () => {
    void storePressureSettings();
  });
}
openPopup().catch((error: unknown) => {
  console.error("No Sale could not read its switch or count:", error);
  currentSwitchState = null;
  currentPagesChangedCount = null;
  drawCurrent();
});
