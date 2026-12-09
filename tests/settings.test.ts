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
  withScope,
} from "../src/settings.ts";

const ONE_HOUR_MILLISECONDS = 3_600_000;

describe("switchStateFrom", () => {
  it("reads nothing stored as the first run: on, every shop, never turned off", () => {
    expect(switchStateFrom(undefined)).toEqual(DEFAULT_SWITCH_STATE);
    expect(DEFAULT_SWITCH_STATE.isOn).toBe(true);
    expect(DEFAULT_SWITCH_STATE.scope).toBe("every-shop");
  });

  it("reads a stored switch as it is", () => {
    const stored: SwitchState = {
      isOn: false,
      scope: "amazon-alone",
      offSinceMilliseconds: 1_000,
      timesTurnedOff: 2,
      longestOffMilliseconds: 5_000,
    };
    expect(switchStateFrom(stored)).toEqual(stored);
  });

  it("reads a value that is not a switch as unreadable, never as off", () => {
    for (const notASwitch of ["off", 0, false, { isOn: "no" }, { isOn: false, scope: "mars" }]) {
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

  it("keeps where it applies when the scope changes", () => {
    expect(withScope(DEFAULT_SWITCH_STATE, "amazon-alone").scope).toBe("amazon-alone");
  });
});

describe("isOnForShop", () => {
  it("is on for Amazon when the switch is on, whatever its scope", () => {
    expect(isOnForShop(DEFAULT_SWITCH_STATE, "amazon")).toBe(true);
    expect(isOnForShop(withScope(DEFAULT_SWITCH_STATE, "amazon-alone"), "amazon")).toBe(true);
  });

  it("is off for Amazon when the switch is off, whatever its scope", () => {
    const offState = turnedOff(DEFAULT_SWITCH_STATE, 0);
    expect(isOnForShop(offState, "amazon")).toBe(false);
    expect(isOnForShop(withScope(offState, "amazon-alone"), "amazon")).toBe(false);
  });

  it("is on when the switch cannot be read: pages are changed as before", () => {
    expect(isOnForShop(null, "amazon")).toBe(true);
  });
});
