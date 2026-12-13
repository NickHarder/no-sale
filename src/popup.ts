/**
 * The toolbar popup (the wireframes' SC-03): it reads the switch and the count from
 * `chrome.storage.local` as it opens, draws them, and writes the switch when the shopper turns it
 * or changes where it applies. What it says comes from `popup-view.ts`.
 */
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import { type PopupView, popupView } from "./popup-view.ts";
import {
  PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY,
  SEARCHES_COUNT_KEY,
  searchCountsText,
} from "./search-counts.ts";
import {
  DEFAULT_SWITCH_STATE,
  SWITCH_STATE_KEY,
  type SwitchScope,
  type SwitchState,
  switchStateFrom,
  turnedOff,
  turnedOn,
  withScope,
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
const switchLabel = popupElement("switch-label", HTMLSpanElement);
const offForLine = popupElement("off-for", HTMLParagraphElement);
const scopeChoices = popupElement("scope", HTMLFieldSetElement);
const errorLine = popupElement("error", HTMLParagraphElement);
const countLine = popupElement("count", HTMLParagraphElement);
const searchCountsLine = popupElement("search-counts", HTMLParagraphElement);
const reloadHint = popupElement("reload-hint", HTMLParagraphElement);

/** What the live region says once the switch has changed: the open page keeps its old state. */
const RELOAD_HINT_TEXT = "Reload the page to see the change.";

/** The switch as last read or written, or null when it could not be read. */
let currentSwitchState: SwitchState | null = null;

/** The count as last read, or null when it could not be read. */
let currentPagesChangedCount: number | null = null;

/** Draw a view into the popup. */
function draw(view: PopupView): void {
  switchLabel.textContent = view.switchText;
  switchControl.textContent = view.isSwitchOn ? "on" : "off";
  switchControl.setAttribute("aria-checked", view.isSwitchOn ? "true" : "false");
  switchControl.disabled = !view.isSwitchReadable;
  offForLine.textContent = view.offForText ?? "";
  offForLine.hidden = view.offForText === null;
  for (const scopeChoice of Array.from(scopeChoices.querySelectorAll("input"))) {
    scopeChoice.checked = scopeChoice.value === view.scope;
    scopeChoice.disabled = !view.isSwitchReadable;
  }
  errorLine.textContent = view.errorText ?? "";
  errorLine.hidden = view.errorText === null;
  countLine.textContent = view.countText;
}

/** Draw the popup from what was last read or written. */
function drawCurrent(): void {
  draw(popupView(currentSwitchState, currentPagesChangedCount, Date.now()));
}

/** Store a new switch, then draw it and say to reload; on failure, keep the old one and say so. */
async function storeSwitch(nextSwitchState: SwitchState): Promise<void> {
  const previousSwitchState = currentSwitchState;
  try {
    await chrome.storage.local.set({ [SWITCH_STATE_KEY]: nextSwitchState });
    currentSwitchState = nextSwitchState;
    drawCurrent();
    reloadHint.textContent = RELOAD_HINT_TEXT;
  } catch (error: unknown) {
    console.error("No Sale could not store its switch:", error);
    currentSwitchState = previousSwitchState;
    drawCurrent();
    const stillWhat = previousSwitchState?.isOn === false ? "off" : "on";
    errorLine.textContent = `Couldn't change the switch. No Sale is still ${stillWhat}. Try again.`;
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

/** Set where the switch applies. */
async function chooseScope(scope: SwitchScope): Promise<void> {
  const switchState = currentSwitchState ?? DEFAULT_SWITCH_STATE;
  await storeSwitch(withScope(switchState, scope));
}

/** Read the switch and the count, and draw them. */
async function openPopup(): Promise<void> {
  const stored = await chrome.storage.local.get([
    SWITCH_STATE_KEY,
    PAGES_CHANGED_COUNT_KEY,
    SEARCHES_COUNT_KEY,
    PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY,
  ]);
  currentSwitchState = switchStateFrom(stored[SWITCH_STATE_KEY]);
  currentPagesChangedCount = pagesChangedCountFrom(stored[PAGES_CHANGED_COUNT_KEY]);
  drawCurrent();
  const searchCounts = searchCountsText(
    pagesChangedCountFrom(stored[SEARCHES_COUNT_KEY]),
    pagesChangedCountFrom(stored[PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY]),
  );
  searchCountsLine.textContent = searchCounts ?? "";
  searchCountsLine.hidden = searchCounts === null;
}

switchControl.addEventListener("click", () => {
  void toggleSwitch();
});
scopeChoices.addEventListener("change", (event) => {
  const chosen = event.target;
  if (
    chosen instanceof HTMLInputElement &&
    (chosen.value === "every-shop" || chosen.value === "amazon-alone")
  ) {
    void chooseScope(chosen.value);
  }
});
openPopup().catch((error: unknown) => {
  console.error("No Sale could not read its switch or count:", error);
  currentSwitchState = null;
  currentPagesChangedCount = null;
  drawCurrent();
});
