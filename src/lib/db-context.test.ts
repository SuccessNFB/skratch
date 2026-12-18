import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { closeDbStore, getDbStore, runWithDb, runWithDbStore, type DbStore } from "./db-context";

describe("Postgres request lifecycle", () => {
  it("closes the request client after the handler succeeds", async () => {
    const events: string[] = [];
    const result = await runWithDb(async () => {
      const store = getDbStore();
      assert.ok(store);
      store.close = async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        events.push("closed");
      };
      events.push("work");
      return "ok";
    });
    assert.equal(result, "ok");
    assert.deepEqual(events, ["work", "closed"]);
  });

  it("closes the request client when the handler rejects", async () => {
    const events: string[] = [];
    await assert.rejects(
      runWithDb(async () => {
        const store = getDbStore();
        assert.ok(store);
        store.close = async () => {
          events.push("closed");
        };
        events.push("work");
        throw new Error("boom");
      }),
      /boom/,
    );
    assert.deepEqual(events, ["work", "closed"]);
  });

  it("keeps the store open until the caller closes it, and closes only once", async () => {
    const store: DbStore = {};
    let closes = 0;
    await runWithDbStore(store, () => {
      const current = getDbStore();
      assert.ok(current);
      assert.equal(current, store);
      current.close = async () => {
        closes += 1;
      };
    });
    assert.equal(closes, 0);
    await closeDbStore(store);
    await closeDbStore(store);
    assert.equal(closes, 1);
  });
});
