/**
 * EV-07, nothing leaves the browser: the extension's code names no way to send or share data, the
 * manifest asks for local storage and Amazon's pages and nothing more, and the package ships no
 * runtime dependency (the plan's invariants; the audit's SEC-02, SEC-04, ARCH-06).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/** The repository's root, one folder above this test. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The extension's source folder. */
const SOURCE_FOLDER = join(REPOSITORY_ROOT, "src");

/** The names of every way a page or a script could send data out, or share it with Amazon. */
const WAYS_OUT = [
  "localStorage",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "sendBeacon",
  "EventSource",
];

/** The only pages the extension runs on. */
const AMAZON_PAGES = "https://www.amazon.com/*";

/** Read a JSON file of the repository as an object of unknown values. */
function readJsonObject(relativePath: string): Record<string, unknown> {
  const parsedValue: unknown = JSON.parse(
    readFileSync(join(REPOSITORY_ROOT, relativePath), "utf8"),
  );
  expect(typeof parsedValue).toBe("object");
  return parsedValue as Record<string, unknown>;
}

describe("the extension's code", () => {
  const sourceFileNames = readdirSync(SOURCE_FOLDER).filter((fileName) =>
    /\.(ts|html|json)$/.test(fileName),
  );

  it("exists", () => {
    expect(sourceFileNames.length).toBeGreaterThan(0);
  });

  for (const sourceFileName of sourceFileNames) {
    it(`${sourceFileName} names no way out of the browser`, () => {
      const sourceText = readFileSync(join(SOURCE_FOLDER, sourceFileName), "utf8");
      const namedWaysOut = WAYS_OUT.filter((wayOut) =>
        new RegExp(`\\b${wayOut}\\b`).test(sourceText),
      );
      expect(namedWaysOut).toEqual([]);
    });
  }
});

describe("the manifest", () => {
  const manifest = readJsonObject("src/manifest.json");

  it("is Manifest V3", () => {
    expect(manifest.manifest_version).toBe(3);
  });

  it("asks for local storage and nothing else", () => {
    expect(manifest.permissions).toEqual(["storage"]);
    expect(manifest.optional_permissions).toBeUndefined();
  });

  it("has no host permissions beside its content scripts' pages", () => {
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.optional_host_permissions).toBeUndefined();
  });

  it("runs only on Amazon's pages", () => {
    const contentScripts = manifest.content_scripts;
    expect(Array.isArray(contentScripts)).toBe(true);
    const matchedPages = (contentScripts as { matches?: unknown }[]).flatMap(
      (contentScript) => contentScript.matches,
    );
    expect(matchedPages).toEqual([AMAZON_PAGES]);
  });

  it("suggests a keyboard shortcut that opens the popup (the wireframes' accessibility floor)", () => {
    const commands = manifest.commands as Record<string, { suggested_key?: { default?: string } }>;
    expect(commands?._execute_action?.suggested_key?.default).toMatch(/^(Ctrl|Alt)\+/);
  });

  it("describes No Sale in the family's voice, within the store's 132 characters", () => {
    expect(manifest.description).toBe(
      "Hides the “was” price and savings on Amazon.com, so you judge the price on its own. Nothing leaves your browser.",
    );
    expect(String(manifest.description).length).toBeLessThanOrEqual(132);
  });

  it("runs a service worker of its own package for the badge and the welcome page", () => {
    expect(manifest.background).toEqual({ service_worker: "background.js" });
  });

  it("loads no code from anywhere but its package", () => {
    const manifestText = JSON.stringify(manifest);
    expect(manifestText).not.toMatch(/https?:\/\/(?!www\.amazon\.com\/\*)/);
  });
});

describe("the package", () => {
  it("ships no runtime dependency", () => {
    const packageFile = readJsonObject("package.json");
    expect(packageFile.dependencies).toBeUndefined();
  });
});
