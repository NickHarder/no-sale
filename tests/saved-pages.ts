/**
 * The saved Amazon pages under `tests/pages/`, as the tests read them: the index, and each page
 * parsed into a document with no script run.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The folder of the saved pages. */
export const SAVED_PAGES_FOLDER = join(import.meta.dirname, "pages");

/** One saved page, as `tests/pages/index.json` lists it. */
export interface SavedPage {
  readonly fileName: string;
  readonly address: string;
  readonly savedAt: string;
  readonly kind: "product" | "search";
  readonly hasSale: boolean;
  readonly shows: string;
}

/** Thrown when `tests/pages/index.json` does not hold what a saved page needs. */
export class SavedPagesIndexError extends Error {
  override readonly name = "SavedPagesIndexError";
}

/** Say whether a value read from the index is one saved page's entry. */
function isSavedPage(value: unknown): value is SavedPage {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  const hasEveryField =
    typeof entry.fileName === "string" &&
    typeof entry.address === "string" &&
    typeof entry.savedAt === "string" &&
    (entry.kind === "product" || entry.kind === "search") &&
    typeof entry.hasSale === "boolean" &&
    typeof entry.shows === "string";
  return hasEveryField;
}

/** Return every saved page the index lists, in its order. */
export function savedPages(): readonly SavedPage[] {
  const indexText = readFileSync(join(SAVED_PAGES_FOLDER, "index.json"), "utf8");
  const indexEntries: unknown = JSON.parse(indexText);
  if (!Array.isArray(indexEntries) || !indexEntries.every(isSavedPage)) {
    throw new SavedPagesIndexError(
      "tests/pages/index.json must be a list of { fileName, address, savedAt, kind, hasSale, shows }.",
    );
  }
  return indexEntries;
}

/** Return a saved page's HTML as it was committed. */
export function savedPageHtml(savedPage: SavedPage): string {
  const pageHtml = readFileSync(join(SAVED_PAGES_FOLDER, savedPage.fileName), "utf8");
  return pageHtml;
}

/** Parse a saved page into a document, in the test's DOM (happy-dom), with no script run. */
export function savedPageDocument(savedPage: SavedPage): Document {
  const parsedDocument = new DOMParser().parseFromString(savedPageHtml(savedPage), "text/html");
  return parsedDocument;
}
