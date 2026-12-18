/**
 * The toolbar and store icons: the manifest names a PNG for each size Chrome asks for (16, 32, 48
 * and 128 pixels), each file is in `src/icons/` at the size its key says, and the build copies them
 * into `dist/`. Without them Chrome shows its generic puzzle piece, and the store refuses the item.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/** The extension's source folder, where the manifest's paths start. */
const SOURCE_FOLDER = join(import.meta.dirname, "..", "src");

/** The folder of `src/` the icons are in, which the build copies whole into `dist/`. */
const ICON_FOLDER_NAME = "icons";

/** The icon sizes Chrome uses, in pixels: toolbar, toolbar at 2x, the extensions page, the store. */
const ICON_SIZES_PIXELS = ["16", "32", "48", "128"];

/** The sizes the toolbar button draws, in pixels. */
const TOOLBAR_ICON_SIZES_PIXELS = ["16", "32"];

/** Read the width and height of a PNG from its header, in pixels. */
function pngSizePixels(pngBytes: Buffer): { widthPixels: number; heightPixels: number } {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(pngBytes.subarray(0, 8).equals(pngSignature), "a PNG signature").toBe(true);
  return { widthPixels: pngBytes.readUInt32BE(16), heightPixels: pngBytes.readUInt32BE(20) };
}

/** Read the manifest's map of icon sizes to paths, under a key such as `icons`. */
function iconPathsBySize(iconMap: unknown): Record<string, string> {
  expect(typeof iconMap).toBe("object");
  return iconMap as Record<string, string>;
}

const manifest = JSON.parse(readFileSync(join(SOURCE_FOLDER, "manifest.json"), "utf8")) as {
  icons?: unknown;
  action?: { default_icon?: unknown };
};

describe("the manifest's icons", () => {
  const iconPaths = iconPathsBySize(manifest.icons);

  it("name every size Chrome uses", () => {
    expect(Object.keys(iconPaths).sort()).toEqual([...ICON_SIZES_PIXELS].sort());
  });

  for (const sizePixels of ICON_SIZES_PIXELS) {
    it(`${sizePixels} px is a PNG of that size in the icons folder`, () => {
      const iconPath = iconPaths[sizePixels] ?? "";
      expect(iconPath.startsWith(`${ICON_FOLDER_NAME}/`)).toBe(true);
      const size = pngSizePixels(readFileSync(join(SOURCE_FOLDER, iconPath)));
      expect(size).toEqual({ widthPixels: Number(sizePixels), heightPixels: Number(sizePixels) });
    });
  }

  it("give the toolbar button the same pictures", () => {
    const toolbarIconPaths = iconPathsBySize(manifest.action?.default_icon);
    expect(Object.keys(toolbarIconPaths).sort()).toEqual([...TOOLBAR_ICON_SIZES_PIXELS].sort());
    for (const sizePixels of TOOLBAR_ICON_SIZES_PIXELS) {
      expect(toolbarIconPaths[sizePixels]).toBe(iconPaths[sizePixels]);
    }
  });
});
