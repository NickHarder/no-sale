/**
 * What the toolbar popup (the wireframes' SC-03) says, worked out from the switch and the count,
 * with no DOM, so the words are tested on their own. The words are drafts: the owner's creative
 * call, as the plan's phase 2 says. What is fixed: no money, no list of pages, and the time off only
 * while off.
 */
import type { SwitchState } from "./settings.ts";
import { SHOP_DISPLAY_NAMES, type Shop } from "./shops.ts";

/** Everything the popup draws. */
export interface PopupView {
  readonly switchText: "On" | "Off";
  readonly isSwitchOn: boolean;
  readonly isSwitchReadable: boolean;
  readonly shopLabel: string | null;
  readonly isOnForShop: boolean;
  readonly showsWhereItWorks: boolean;
  readonly offForText: string | null;
  readonly countText: string;
  readonly errorText: string | null;
}

const ONE_MINUTE_MILLISECONDS = 60_000;
const ONE_HOUR_MILLISECONDS = 60 * ONE_MINUTE_MILLISECONDS;
const ONE_DAY_MILLISECONDS = 24 * ONE_HOUR_MILLISECONDS;

/** What the popup says when the switch cannot be read. */
const UNREADABLE_SWITCH_TEXT =
  "Couldn't read the setting, so pages are still changed. Reopen to retry.";

/** Write a whole number of a unit, in the singular for one. */
function unitText(amount: number, singularUnit: string): string {
  const unit = amount === 1 ? singularUnit : `${singularUnit}s`;
  return `${amount} ${unit}`;
}

/**
 * Say how long No Sale has been off, in the two largest units that apply.
 *
 * @param offMilliseconds - How long it has been off.
 * @returns A sentence such as "Off for 2 days, 3 hours."
 */
export function offDurationText(offMilliseconds: number): string {
  const days = Math.floor(offMilliseconds / ONE_DAY_MILLISECONDS);
  const hours = Math.floor((offMilliseconds % ONE_DAY_MILLISECONDS) / ONE_HOUR_MILLISECONDS);
  const minutes = Math.floor((offMilliseconds % ONE_HOUR_MILLISECONDS) / ONE_MINUTE_MILLISECONDS);
  if (days > 0) {
    return `Off for ${unitText(days, "day")}, ${unitText(hours, "hour")}.`;
  }
  if (hours > 0) {
    return `Off for ${unitText(hours, "hour")}, ${unitText(minutes, "minute")}.`;
  }
  if (minutes > 0) {
    return `Off for ${unitText(minutes, "minute")}.`;
  }
  return "Off for less than a minute.";
}

/** Say how many pages No Sale has changed, or why it cannot. */
function countText(pagesChangedCount: number | null): string {
  if (pagesChangedCount === null) {
    return "Count unavailable.";
  }
  if (pagesChangedCount === 0) {
    return "No pages changed yet.";
  }
  return `${unitText(pagesChangedCount, "page")} changed`;
}

/**
 * Work out what the popup draws.
 *
 * @param switchState - The switch, or null when it could not be read.
 * @param pagesChangedCount - The count, or null when it could not be read.
 * @param nowMilliseconds - The time, as `Date.now()` gives it.
 * @param shop - The shop of the page in front, or null when it is not one No Sale works on.
 * @param shopsOff - The shops turned off one by one.
 * @returns What the popup draws.
 */
export function popupView(
  switchState: SwitchState | null,
  pagesChangedCount: number | null,
  nowMilliseconds: number,
  shop: Shop | null,
  shopsOff: readonly Shop[],
): PopupView {
  const isSwitchReadable = switchState !== null;
  const isSwitchOn = switchState === null || switchState.isOn;
  const offSinceMilliseconds = switchState?.offSinceMilliseconds ?? null;
  const offForText =
    !isSwitchOn && offSinceMilliseconds !== null
      ? offDurationText(Math.max(0, nowMilliseconds - offSinceMilliseconds))
      : null;
  const view: PopupView = {
    switchText: isSwitchOn ? "On" : "Off",
    isSwitchOn,
    isSwitchReadable,
    // One switch at a time: with everything off, a shop's own switch would change nothing.
    shopLabel:
      shop !== null && isSwitchReadable && isSwitchOn ? `On ${SHOP_DISPLAY_NAMES[shop]}` : null,
    isOnForShop: shop !== null && !shopsOff.includes(shop),
    showsWhereItWorks: shop === null,
    offForText,
    countText: countText(pagesChangedCount),
    errorText: isSwitchReadable ? null : UNREADABLE_SWITCH_TEXT,
  };
  return view;
}
