/**
 * The toolbar popup (the wireframes' SC-03): it reads the switch, the choice about pressure lines
 * (`pressure-settings.ts`) and the count from
 * `chrome.storage.local` as it opens, draws them, and writes the switch when the shopper turns it.
 * Open shop tabs follow the switch at once (the content script listens for it), so the live
 * region says what changed rather than asking for a reload. What it says comes from
 * `popup-view.ts`.
 */
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import { type PopupView, popupView } from "./popup-view.ts";
import {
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

/** Store the choice the two boxes show, and draw it; open shop tabs follow at once. */
async function storePressureSettings(): Promise<void> {
  const settings: PressureSettings = {
    hidesPressure: hidesPressureBox.checked,
    hidesLowStock: hidesLowStockBox.checked,
  };
  drawPressureSettings(settings);
  await chrome.storage.local.set({ [PRESSURE_SETTINGS_KEY]: settings });
}

/** What the live region says once the switch is turned off: open shop tabs change at once. */
const TURNED_OFF_TEXT = "Discounts are showing now.";

/** What the live region says once the switch is turned on again. */
const TURNED_ON_TEXT = "Discounts are hidden again.";

/** The switch as last read or written, or null when it could not be read. */
let currentSwitchState: SwitchState | null = null;

/** The count as last read, or null when it could not be read. */
let currentPagesChangedCount: number | null = null;

/** Draw a view into the popup. */
function draw(view: PopupView): void {
  switchControl.textContent = view.switchText;
  switchControl.setAttribute("aria-checked", view.isSwitchOn ? "true" : "false");
  switchControl.disabled = !view.isSwitchReadable;
  offForLine.textContent = view.offForText ?? "";
  offForLine.hidden = view.offForText === null;
  errorLine.textContent = view.errorText ?? "";
  errorLine.hidden = view.errorText === null;
  countLine.textContent = view.countText;
}

/** Draw the popup from what was last read or written. */
function drawCurrent(): void {
  draw(popupView(currentSwitchState, currentPagesChangedCount, Date.now()));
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
    const stillWhat = previousSwitchState?.isOn === false ? "off" : "on";
    errorLine.textContent = `Couldn't save. Still ${stillWhat}. Try again.`;
    errorLine.hidden = false;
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
  const stored = await chrome.storage.local.get([
    SWITCH_STATE_KEY,
    PAGES_CHANGED_COUNT_KEY,
    PRESSURE_SETTINGS_KEY,
  ]);
  drawPressureSettings(pressureSettingsFrom(stored[PRESSURE_SETTINGS_KEY]));
  currentSwitchState = switchStateFrom(stored[SWITCH_STATE_KEY]);
  currentPagesChangedCount = pagesChangedCountFrom(stored[PAGES_CHANGED_COUNT_KEY]);
  drawCurrent();
}

switchControl.addEventListener("click", () => {
  void toggleSwitch();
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
