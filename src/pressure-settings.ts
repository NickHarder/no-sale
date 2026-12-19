/**
 * The shopper's choice about pressure lines (`urgency-rules.ts`): hide them all (the default), keep
 * the low-stock ones ("Only 1 left in stock") while hiding the rest, or keep them all. Kept in
 * `chrome.storage.local` only; written by the popup, read by the content script, which puts a mark
 * on the page for each line kind kept, so the stylesheet's rules let those lines show.
 */

/** The key the choice is kept under. */
export const PRESSURE_SETTINGS_KEY = "noSalePressure";

/** Put on the page while every pressure line is kept. */
export const KEEP_PRESSURE_ATTRIBUTE = "data-no-sale-keep-pressure";

/** Put on the page while low-stock lines are kept. */
export const KEEP_LOW_STOCK_ATTRIBUTE = "data-no-sale-keep-low-stock";

/** The choice, as stored. */
export interface PressureSettings {
  readonly hidesPressure: boolean;
  readonly hidesLowStock: boolean;
}

/** The first run: every pressure line hidden, low stock included. */
export const DEFAULT_PRESSURE_SETTINGS: PressureSettings = {
  hidesPressure: true,
  hidesLowStock: true,
};

/**
 * Read the stored choice; anything that is not one is the default, so lines stay hidden.
 *
 * @param storedValue - What storage holds under the key.
 * @returns The choice.
 */
export function pressureSettingsFrom(storedValue: unknown): PressureSettings {
  if (typeof storedValue !== "object" || storedValue === null) {
    return DEFAULT_PRESSURE_SETTINGS;
  }
  const stored = storedValue as Record<string, unknown>;
  if (typeof stored.hidesPressure !== "boolean" || typeof stored.hidesLowStock !== "boolean") {
    return DEFAULT_PRESSURE_SETTINGS;
  }
  return { hidesPressure: stored.hidesPressure, hidesLowStock: stored.hidesLowStock };
}

/**
 * Put the marks for a choice on the page's root, or take them off.
 *
 * @param root - The page's `<html>` element.
 * @param settings - The choice.
 */
export function markPressureChoice(root: Element, settings: PressureSettings): void {
  root.toggleAttribute(KEEP_PRESSURE_ATTRIBUTE, !settings.hidesPressure);
  root.toggleAttribute(KEEP_LOW_STOCK_ATTRIBUTE, !settings.hidesLowStock);
}
