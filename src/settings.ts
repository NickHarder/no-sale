/**
 * The switch (the architecture's DATA-04): whether No Sale is on, where it applies, since when it
 * has been off, and, for DR-02, how often it was turned off and the longest stretch it stayed off.
 * Kept in `chrome.storage.local` only (the audit's SEC-04); read by the content script and the
 * popup, written by the popup.
 */

/** Where the switch applies: every shop No Sale works on, or Amazon alone. */
export type SwitchScope = "every-shop" | "amazon-alone";

/** A shop No Sale works on. Amazon is the only one today. */
export type Shop = "amazon";

/** The switch as it is stored. */
export interface SwitchState {
  readonly isOn: boolean;
  readonly scope: SwitchScope;
  readonly offSinceMilliseconds: number | null;
  readonly timesTurnedOff: number;
  readonly longestOffMilliseconds: number;
}

/** The key the switch is kept under. */
export const SWITCH_STATE_KEY = "noSaleSwitch";

/** The switch on the first run: on, for every shop, never turned off. */
export const DEFAULT_SWITCH_STATE: SwitchState = {
  isOn: true,
  scope: "every-shop",
  offSinceMilliseconds: null,
  timesTurnedOff: 0,
  longestOffMilliseconds: 0,
};

/** Say whether a value is a whole, non-negative number. */
function isWholeCount(value: unknown): value is number {
  const isWhole = typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
  return isWhole;
}

/**
 * Read a stored switch. Nothing stored is the first run; anything else that is not a switch is
 * unreadable, and an unreadable switch is never read as off.
 *
 * @param storedValue - What `chrome.storage.local` holds under the switch's key.
 * @returns The switch, or null when what is stored cannot be read as one.
 */
export function switchStateFrom(storedValue: unknown): SwitchState | null {
  if (storedValue === undefined) {
    return DEFAULT_SWITCH_STATE;
  }
  if (typeof storedValue !== "object" || storedValue === null) {
    return null;
  }
  const stored = storedValue as Record<string, unknown>;
  const isReadable =
    typeof stored.isOn === "boolean" &&
    (stored.scope === "every-shop" || stored.scope === "amazon-alone") &&
    (stored.offSinceMilliseconds === null || isWholeCount(stored.offSinceMilliseconds)) &&
    isWholeCount(stored.timesTurnedOff) &&
    isWholeCount(stored.longestOffMilliseconds);
  if (!isReadable) {
    return null;
  }
  const switchState: SwitchState = {
    isOn: stored.isOn as boolean,
    scope: stored.scope as SwitchScope,
    offSinceMilliseconds: stored.offSinceMilliseconds as number | null,
    timesTurnedOff: stored.timesTurnedOff as number,
    longestOffMilliseconds: stored.longestOffMilliseconds as number,
  };
  return switchState;
}

/**
 * Turn the switch off, noting when and counting it; a switch already off is left as it is.
 *
 * @param switchState - The switch before.
 * @param nowMilliseconds - The time, as `Date.now()` gives it.
 * @returns The switch after.
 */
export function turnedOff(switchState: SwitchState, nowMilliseconds: number): SwitchState {
  if (!switchState.isOn) {
    return switchState;
  }
  const offState: SwitchState = {
    ...switchState,
    isOn: false,
    offSinceMilliseconds: nowMilliseconds,
    timesTurnedOff: switchState.timesTurnedOff + 1,
  };
  return offState;
}

/**
 * Turn the switch on, keeping the longest stretch it has stayed off; a switch already on is left.
 *
 * @param switchState - The switch before.
 * @param nowMilliseconds - The time, as `Date.now()` gives it.
 * @returns The switch after.
 */
export function turnedOn(switchState: SwitchState, nowMilliseconds: number): SwitchState {
  if (switchState.isOn) {
    return switchState;
  }
  const offStretchMilliseconds =
    switchState.offSinceMilliseconds === null
      ? 0
      : Math.max(0, nowMilliseconds - switchState.offSinceMilliseconds);
  const onState: SwitchState = {
    ...switchState,
    isOn: true,
    offSinceMilliseconds: null,
    longestOffMilliseconds: Math.max(switchState.longestOffMilliseconds, offStretchMilliseconds),
  };
  return onState;
}

/**
 * Set where the switch applies.
 *
 * @param switchState - The switch before.
 * @param scope - Every shop, or Amazon alone.
 * @returns The switch after.
 */
export function withScope(switchState: SwitchState, scope: SwitchScope): SwitchState {
  const scopedState: SwitchState = { ...switchState, scope };
  return scopedState;
}

/**
 * Say whether No Sale changes a shop's pages. Off applies to Amazon under either scope, since
 * Amazon is in both; an unreadable switch leaves pages changed, as before.
 *
 * @param switchState - The switch, or null when it could not be read.
 * @param shop - The shop of the page.
 * @returns True when the shop's pages are changed.
 */
export function isOnForShop(switchState: SwitchState | null, shop: Shop): boolean {
  if (switchState === null) {
    return true;
  }
  const isAppliedToShop = switchState.scope === "every-shop" || shop === "amazon";
  const isOn = switchState.isOn || !isAppliedToShop;
  return isOn;
}
