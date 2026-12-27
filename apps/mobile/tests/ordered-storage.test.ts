import assert from "node:assert/strict";
import test from "node:test";
import { withOrderedWrites } from "../src/lib/ordered-storage";

test("the last of two quick saves wins even when the first one is slower", async () => {
  const saved = new Map<string, string>();
  const delays = [30, 0];
  const storage = withOrderedWrites({
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => {
      await new Promise((resolve) => setTimeout(resolve, delays.shift()));
      saved.set(key, value);
    },
    removeItem: async (key) => saved.delete(key),
  });

  await Promise.all([storage.setItem("city", "riyadh"), storage.setItem("city", "new-york")]);

  assert.equal(await storage.getItem("city"), "new-york");
});

test("a failed save is reported and does not block the next one", async () => {
  const saved = new Map<string, string>();
  let shouldFail = true;
  const storage = withOrderedWrites({
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => {
      if (shouldFail) {
        shouldFail = false;
        throw new Error("database is locked");
      }
      saved.set(key, value);
    },
    removeItem: async (key) => saved.delete(key),
  });

  const failed = storage.setItem("city", "riyadh");
  const next = storage.setItem("city", "new-york");

  await assert.rejects(failed, /locked/);
  await next;
  assert.equal(await storage.getItem("city"), "new-york");
});
