/**
 * The service worker: the "off" badge follows the switch, and a first install opens the welcome
 * page, with a stand-in for the `chrome` API that records what the worker asks of it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_SWITCH_STATE, SWITCH_STATE_KEY, turnedOff } from "../src/settings.ts";

/** What the worker asked of the stand-in `chrome`. */
interface Recorded {
  badgeTexts: string[];
  titles: string[];
  openedAddresses: string[];
}

/** The listeners the worker added, so a test can call them. */
interface Listeners {
  installed: ((details: { reason: string }) => void)[];
  startup: (() => void)[];
  storageChanged: ((changes: Record<string, { newValue?: unknown }>, areaName: string) => void)[];
}

/** Stand a fake `chrome` up with this stored value, load the worker, and return its records. */
async function loadWorker(
  storedSwitch: unknown,
): Promise<{ recorded: Recorded; listeners: Listeners }> {
  const recorded: Recorded = { badgeTexts: [], titles: [], openedAddresses: [] };
  const listeners: Listeners = { installed: [], startup: [], storageChanged: [] };
  const fakeChrome = {
    action: {
      setBadgeText: async (details: { text: string }) => {
        recorded.badgeTexts.push(details.text);
      },
      setBadgeBackgroundColor: async () => {
        // The colour is not part of what these tests check.
      },
      setTitle: async (details: { title: string }) => {
        recorded.titles.push(details.title);
      },
    },
    runtime: {
      getURL: (path: string) => `chrome-extension://no-sale/${path}`,
      onInstalled: {
        addListener: (listener: Listeners["installed"][number]) =>
          listeners.installed.push(listener),
      },
      onStartup: {
        addListener: (listener: Listeners["startup"][number]) => listeners.startup.push(listener),
      },
    },
    storage: {
      local: {
        get: async () => (storedSwitch === undefined ? {} : { [SWITCH_STATE_KEY]: storedSwitch }),
      },
      onChanged: {
        addListener: (listener: Listeners["storageChanged"][number]) =>
          listeners.storageChanged.push(listener),
      },
    },
    tabs: {
      create: async (details: { url: string }) => {
        recorded.openedAddresses.push(details.url);
      },
    },
  };
  vi.stubGlobal("chrome", fakeChrome);
  vi.resetModules();
  await import("../src/background.ts");
  return { recorded, listeners };
}

/** Let the worker's promises settle. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("the service worker", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the welcome page on a first install, and not on an update", async () => {
    const { recorded, listeners } = await loadWorker(undefined);
    for (const listener of listeners.installed) listener({ reason: "install" });
    for (const listener of listeners.installed) listener({ reason: "update" });
    await settle();
    expect(recorded.openedAddresses).toEqual(["chrome-extension://no-sale/welcome.html"]);
  });

  it("shows no badge while on", async () => {
    const { recorded, listeners } = await loadWorker(DEFAULT_SWITCH_STATE);
    for (const listener of listeners.startup) listener();
    await settle();
    expect(recorded.badgeTexts).toEqual([""]);
    expect(recorded.titles).toEqual(["No Sale"]);
  });

  it("shows 'off' while off, read at startup", async () => {
    const { recorded, listeners } = await loadWorker(turnedOff(DEFAULT_SWITCH_STATE, 1000));
    for (const listener of listeners.startup) listener();
    await settle();
    expect(recorded.badgeTexts).toEqual(["off"]);
    expect(recorded.titles[0]).toMatch(/off/);
  });

  it("follows the switch as it changes, and ignores other keys", async () => {
    const { recorded, listeners } = await loadWorker(DEFAULT_SWITCH_STATE);
    const offSwitch = turnedOff(DEFAULT_SWITCH_STATE, 1000);
    for (const listener of listeners.storageChanged) {
      listener({ [SWITCH_STATE_KEY]: { newValue: offSwitch } }, "local");
      listener({ pagesChangedCount: { newValue: 3 } }, "local");
      listener({ [SWITCH_STATE_KEY]: { newValue: DEFAULT_SWITCH_STATE } }, "local");
    }
    await settle();
    expect(recorded.badgeTexts).toEqual(["off", ""]);
  });
});
