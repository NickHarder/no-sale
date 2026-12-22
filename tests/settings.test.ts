/**
 * EV-08, the switch, in its pure part: how a stored switch is read, how turning it off and on
 * changes it (the time it went off, how often, the longest stretch, for DR-02), and whether No Sale
 * is on for a shop. An unreadable switch leaves pages changed, as the wireframes' SC-03 says.
 */
import { describe, expect, it } from "vitest";

import {
  DEFAULT_SWITCH_STATE,
  isOnForShop,
  type SwitchState,
  switchStateFrom,
  turnedOff,
  turnedOn,
} from "../src/settings.ts";
import { shopsOffFrom, withShop } from "../src/shops-off.ts";

const ONE_HOUR_MILLISECONDS = 3_600_000;

describe("switchStateFrom", () => {
  it("reads nothing stored as the first run: on, never turned off", () => {
    expect(switchStateFrom(undefined)).toEqual(DEFAULT_SWITCH_STATE);
    expect(DEFAULT_SWITCH_STATE.isOn).toBe(true);
  });

  it("reads a stored switch as it is", () => {
    const stored: SwitchState = {
      isOn: false,
      offSinceMilliseconds: 1_000,
      timesTurnedOff: 2,
      longestOffMilliseconds: 5_000,
    };
    expect(switchStateFrom(stored)).toEqual(stored);
  });

  it("reads a switch an older version stored, with the scope it had", () => {
    const olderSwitch = { ...turnedOff(DEFAULT_SWITCH_STATE, 5), scope: "every-shop" };
    expect(switchStateFrom(olderSwitch)).toEqual(turnedOff(DEFAULT_SWITCH_STATE, 5));
  });

  it("reads a value that is not a switch as unreadable, never as off", () => {
    for (const notASwitch of ["off", 0, false, { isOn: "no" }, { isOn: false }]) {
      expect(switchStateFrom(notASwitch)).toBeNull();
    }
  });
});

describe("turning the switch", () => {
  it("off records when, and how many times", () => {
    const offState = turnedOff(DEFAULT_SWITCH_STATE, 10 * ONE_HOUR_MILLISECONDS);
    expect(offState.isOn).toBe(false);
    expect(offState.offSinceMilliseconds).toBe(10 * ONE_HOUR_MILLISECONDS);
    expect(offState.timesTurnedOff).toBe(1);
  });

  it("back on keeps the longest stretch it was off", () => {
    const firstOff = turnedOff(DEFAULT_SWITCH_STATE, 0);
    const firstOn = turnedOn(firstOff, 3 * ONE_HOUR_MILLISECONDS);
    const secondOff = turnedOff(firstOn, 4 * ONE_HOUR_MILLISECONDS);
    const secondOn = turnedOn(secondOff, 5 * ONE_HOUR_MILLISECONDS);
    expect(firstOn.isOn).toBe(true);
    expect(firstOn.offSinceMilliseconds).toBeNull();
    expect(secondOn.timesTurnedOff).toBe(2);
    expect(secondOn.longestOffMilliseconds).toBe(3 * ONE_HOUR_MILLISECONDS);
  });

  it("off when it is already off changes nothing", () => {
    const offState = turnedOff(DEFAULT_SWITCH_STATE, 100);
    expect(turnedOff(offState, 900)).toEqual(offState);
  });
});

describe("isOnForShop", () => {
  it("is on for every shop while the switch is on and no shop is turned off", () => {
    expect(isOnForShop(DEFAULT_SWITCH_STATE, [], "amazon")).toBe(true);
    expect(isOnForShop(DEFAULT_SWITCH_STATE, [], "etsy")).toBe(true);
  });

  it("is off only for a shop turned off on its own", () => {
    expect(isOnForShop(DEFAULT_SWITCH_STATE, ["amazon"], "amazon")).toBe(false);
    expect(isOnForShop(DEFAULT_SWITCH_STATE, ["amazon"], "target")).toBe(true);
  });

  it("is off for every shop when the switch is off", () => {
    expect(isOnForShop(turnedOff(DEFAULT_SWITCH_STATE, 0), [], "amazon")).toBe(false);
  });

  it("is on when the switch cannot be read: pages are changed as before", () => {
    expect(isOnForShop(null, [], "amazon")).toBe(true);
  });
});

describe("the shops turned off one by one", () => {
  it("reads nothing, or anything that is not a list, as none", () => {
    for (const storedValue of [undefined, null, "amazon", { amazon: true }, 3]) {
      expect(shopsOffFrom(storedValue)).toEqual([]);
    }
  });

  it("drops names that are not a shop's", () => {
    expect(shopsOffFrom(["etsy", "mars", 4, "amazon"])).toEqual(["amazon", "etsy"]);
  });

  it("turns one shop off and on again, leaving the others", () => {
    const amazonOff = withShop(["etsy"], "amazon", false);
    expect(amazonOff).toEqual(["amazon", "etsy"]);
    expect(withShop(amazonOff, "amazon", true)).toEqual(["etsy"]);
  });
});
