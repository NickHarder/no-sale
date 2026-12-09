/**
 * EV-08, the popup's words, in its pure part: what SC-03 says for each state of the switch and the
 * count. The words are drafts, the owner's creative call (the plan's phase 2); the rules are not:
 * no money, no list of pages, and the time off only while off.
 */
import { describe, expect, it } from "vitest";

import { offDurationText, popupView } from "../src/popup-view.ts";
import { DEFAULT_SWITCH_STATE, turnedOff } from "../src/settings.ts";

const ONE_MINUTE_MILLISECONDS = 60_000;
const ONE_HOUR_MILLISECONDS = 60 * ONE_MINUTE_MILLISECONDS;
const ONE_DAY_MILLISECONDS = 24 * ONE_HOUR_MILLISECONDS;

describe("offDurationText", () => {
  it("says days and hours for a long stretch", () => {
    expect(offDurationText(2 * ONE_DAY_MILLISECONDS + 3 * ONE_HOUR_MILLISECONDS)).toBe(
      "Off for 2 days, 3 hours.",
    );
  });

  it("says hours and minutes within a day, in the singular where it is one", () => {
    expect(offDurationText(ONE_HOUR_MILLISECONDS + ONE_MINUTE_MILLISECONDS)).toBe(
      "Off for 1 hour, 1 minute.",
    );
  });

  it("says minutes within an hour", () => {
    expect(offDurationText(5 * ONE_MINUTE_MILLISECONDS)).toBe("Off for 5 minutes.");
  });

  it("says less than a minute at first", () => {
    expect(offDurationText(20_000)).toBe("Off for less than a minute.");
  });
});

describe("popupView", () => {
  it("shows On, no time off, and the count", () => {
    const view = popupView(DEFAULT_SWITCH_STATE, 37, 0);
    expect(view.switchText).toBe("On");
    expect(view.isSwitchReadable).toBe(true);
    expect(view.offForText).toBeNull();
    expect(view.countText).toBe("37 pages changed");
  });

  it("says one page in the singular", () => {
    expect(popupView(DEFAULT_SWITCH_STATE, 1, 0).countText).toBe("1 page changed");
  });

  it("says where it works while nothing has been changed yet", () => {
    expect(popupView(DEFAULT_SWITCH_STATE, 0, 0).countText).toBe(
      "No pages changed yet. No Sale works on amazon.com.",
    );
  });

  it("shows Off and how long, while off", () => {
    const offState = turnedOff(DEFAULT_SWITCH_STATE, 0);
    const view = popupView(offState, 37, 2 * ONE_DAY_MILLISECONDS + 3 * ONE_HOUR_MILLISECONDS);
    expect(view.switchText).toBe("Off");
    expect(view.offForText).toBe("Off for 2 days, 3 hours.");
  });

  it("says the setting could not be read, and that pages are changed as before", () => {
    const view = popupView(null, 37, 0);
    expect(view.isSwitchReadable).toBe(false);
    expect(view.errorText).toBe(
      "Couldn't read No Sale's setting. Pages are changed as before. Close this and open it again.",
    );
  });

  it("says the count is not available when it cannot be read", () => {
    expect(popupView(DEFAULT_SWITCH_STATE, null, 0).countText).toBe("Count not available.");
  });

  it("never shows money", () => {
    const view = popupView(turnedOff(DEFAULT_SWITCH_STATE, 0), 37, ONE_DAY_MILLISECONDS);
    expect(JSON.stringify(view)).not.toMatch(/[$€£]|saved|sale|deal/i);
  });
});
