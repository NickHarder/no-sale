/**
 * The service worker: it keeps the toolbar icon honest about the switch and greets a new install.
 *
 * - While No Sale is off, the icon carries an "off" badge and its title says so, so the shopper sees
 *   at a glance that Amazon's discounts are showing. It reads the switch when the browser starts,
 *   when No Sale is installed or updated, and whenever the switch changes.
 * - On a first install, it opens the welcome page, which says what No Sale does and how to turn it
 *   off.
 *
 * It reads nothing but the switch and sends nothing anywhere (the audit's SEC-04).
 */
import { isOnForShop, SWITCH_STATE_KEY, type SwitchState, switchStateFrom } from "./settings.ts";

/** The badge shown on the toolbar icon while No Sale is off. */
const OFF_BADGE_TEXT = "off";

/** The toolbar icon's title while No Sale is on. */
const ON_TITLE = "No Sale";

/** The toolbar icon's title while No Sale is off. */
const OFF_TITLE = "No Sale is off: Amazon's discounts are showing";

/** The badge's colour, the family's muted grey. */
const OFF_BADGE_COLOUR = "#6b6f7b";

/** Draw the badge and title for a switch. */
async function drawTheBadge(switchState: SwitchState | null): Promise<void> {
  const isOn = isOnForShop(switchState, "amazon");
  await chrome.action.setBadgeText({ text: isOn ? "" : OFF_BADGE_TEXT });
  await chrome.action.setBadgeBackgroundColor({ color: OFF_BADGE_COLOUR });
  await chrome.action.setTitle({ title: isOn ? ON_TITLE : OFF_TITLE });
}

/** Read the switch and draw the badge from it. */
async function drawTheBadgeFromStorage(): Promise<void> {
  const stored = await chrome.storage.local.get(SWITCH_STATE_KEY);
  await drawTheBadge(switchStateFrom(stored[SWITCH_STATE_KEY]));
}

/** Log a failure to draw the badge; the switch itself is unaffected. */
function noteBadgeFailure(error: unknown): void {
  console.error("No Sale could not draw its toolbar badge:", error);
}

chrome.runtime.onInstalled.addListener((details) => {
  drawTheBadgeFromStorage().catch(noteBadgeFailure);
  if (details.reason === "install") {
    chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") }).catch((error: unknown) => {
      console.error("No Sale could not open its welcome page:", error);
    });
  }
});
chrome.runtime.onStartup.addListener(() => {
  drawTheBadgeFromStorage().catch(noteBadgeFailure);
});
chrome.storage.onChanged.addListener((changes, areaName) => {
  const switchChange = changes[SWITCH_STATE_KEY];
  if (areaName !== "local" || switchChange === undefined) {
    return;
  }
  drawTheBadge(switchStateFrom(switchChange.newValue)).catch(noteBadgeFailure);
});
