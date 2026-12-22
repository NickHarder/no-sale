/**
 * vitest's settings for the end-to-end test alone (`npm run e2e`): the built extension in Chromium,
 * three tests at a time, each in a browser and profile of its own, with the time a browser needs
 * to start.
 */
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.e2e.ts"],
    environment: "node",
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    sequence: { concurrent: true },
    maxConcurrency: 3,
    // Three browsers share CI's two processors, so a frame can come seconds late: a poll waits
    // longer than vitest's one second. It still ends as soon as the page is right.
    expect: { poll: { timeout: 10_000 } },
  },
});
